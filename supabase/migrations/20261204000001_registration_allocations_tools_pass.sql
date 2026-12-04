begin;

create table if not exists public.zone_registration_capacity (
  zone_id uuid primary key references public.zones(id) on delete cascade,
  approved_spaces integer not null default 0 check (approved_spaces >= 0),
  used_spaces integer not null default 0 check (used_spaces >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.zone_registration_payments (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.zones(id) on delete restrict,
  submitted_by uuid references auth.users(id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'rejected')),
  amount_received numeric(12, 2) not null check (amount_received >= 0),
  reference text,
  evidence_path text,
  submitted_at timestamptz not null default now(),
  confirmed_by uuid references auth.users(id) on delete set null,
  confirmed_at timestamptz,
  rejection_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.registration_allocations (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.zones(id) on delete restrict,
  payment_id uuid references public.zone_registration_payments(id) on delete set null,
  allocated_spaces integer not null check (allocated_spaces > 0),
  status text not null default 'approved'
    check (status in ('approved', 'revoked')),
  reference text,
  amount_received numeric(12, 2),
  approved_by uuid references auth.users(id) on delete set null,
  allocation_date timestamptz not null default now(),
  revoked_by uuid references auth.users(id) on delete set null,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.registration_allocation_transactions (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.zones(id) on delete restrict,
  allocation_id uuid references public.registration_allocations(id) on delete set null,
  registration_id uuid references public.registrations(id) on delete set null,
  transaction_type text not null
    check (transaction_type in ('allocation', 'deduction', 'reversal', 'adjustment', 'revocation')),
  spaces_delta integer not null,
  balance_before integer not null check (balance_before >= 0),
  balance_after integer not null check (balance_after >= 0),
  actor_id uuid references auth.users(id) on delete set null,
  reference text,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

create table if not exists public.tools_pass_records (
  registration_id uuid primary key references public.registrations(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'activated', 'failed')),
  activation_available_at timestamptz,
  approved_by uuid references auth.users(id) on delete set null,
  approved_at timestamptz,
  activated_by uuid references auth.users(id) on delete set null,
  activated_at timestamptz,
  failed_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.bulk_upload_batches (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid references public.zones(id) on delete set null,
  actor_id uuid references auth.users(id) on delete set null,
  operation_type text not null
    check (operation_type in ('registration', 'payment', 'tools_pass')),
  file_name text not null,
  status text not null default 'pending'
    check (status in ('pending', 'processing', 'completed', 'failed')),
  total_rows integer not null default 0,
  successful_rows integer not null default 0,
  failed_rows integer not null default 0,
  error_report_path text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table if not exists public.bulk_upload_rows (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.bulk_upload_batches(id) on delete cascade,
  row_number integer not null,
  payload jsonb not null default '{}',
  status text not null default 'pending'
    check (status in ('pending', 'success', 'failed')),
  error_message text,
  created_at timestamptz not null default now()
);

insert into public.zone_registration_capacity (zone_id)
select z.id from public.zones z
on conflict (zone_id) do nothing;

update public.zone_registration_capacity c
set used_spaces = counts.paid_count,
    updated_at = now()
from (
  select zone_id, count(*)::integer as paid_count
  from public.registrations
  where payment_status = 'paid'
    and registration_status = 'registered'
  group by zone_id
) counts
where c.zone_id = counts.zone_id;

create index if not exists zone_registration_payments_zone_status_idx
  on public.zone_registration_payments(zone_id, status, submitted_at desc);
create index if not exists registration_allocations_zone_status_idx
  on public.registration_allocations(zone_id, status, allocation_date desc);
create index if not exists registration_allocation_transactions_zone_idx
  on public.registration_allocation_transactions(zone_id, created_at desc);
create index if not exists tools_pass_records_status_idx
  on public.tools_pass_records(status, activation_available_at);

alter table public.zone_registration_capacity enable row level security;
alter table public.zone_registration_payments enable row level security;
alter table public.registration_allocations enable row level security;
alter table public.registration_allocation_transactions enable row level security;
alter table public.tools_pass_records enable row level security;
alter table public.bulk_upload_batches enable row level security;
alter table public.bulk_upload_rows enable row level security;

drop policy if exists zone_capacity_hq_read on public.zone_registration_capacity;
create policy zone_capacity_hq_read on public.zone_registration_capacity
  for select to authenticated using (public.is_hq_admin());

drop policy if exists zone_capacity_zone_read on public.zone_registration_capacity;
create policy zone_capacity_zone_read on public.zone_registration_capacity
  for select to authenticated
  using (public.is_zone_admin() and zone_id = public.current_app_zone_id());

drop policy if exists zone_payments_hq on public.zone_registration_payments;
create policy zone_payments_hq on public.zone_registration_payments
  for all to authenticated using (public.is_hq_admin()) with check (public.is_hq_admin());

drop policy if exists zone_payments_zone on public.zone_registration_payments;
create policy zone_payments_zone_read on public.zone_registration_payments
  for select to authenticated
  using (public.is_zone_admin() and zone_id = public.current_app_zone_id());

drop policy if exists zone_payments_zone_insert on public.zone_registration_payments;
create policy zone_payments_zone_insert on public.zone_registration_payments
  for insert to authenticated
  with check (
    public.is_zone_admin()
    and zone_id = public.current_app_zone_id()
    and status = 'pending'
    and confirmed_by is null
    and confirmed_at is null
  );

drop policy if exists allocations_hq on public.registration_allocations;
create policy allocations_hq on public.registration_allocations
  for all to authenticated using (public.is_hq_admin()) with check (public.is_hq_admin());

drop policy if exists allocations_zone_read on public.registration_allocations;
create policy allocations_zone_read on public.registration_allocations
  for select to authenticated
  using (public.is_zone_admin() and zone_id = public.current_app_zone_id());

drop policy if exists allocation_transactions_hq on public.registration_allocation_transactions;
create policy allocation_transactions_hq on public.registration_allocation_transactions
  for select to authenticated using (public.is_hq_admin());

drop policy if exists allocation_transactions_zone on public.registration_allocation_transactions;
create policy allocation_transactions_zone on public.registration_allocation_transactions
  for select to authenticated
  using (public.is_zone_admin() and zone_id = public.current_app_zone_id());

drop policy if exists tools_pass_hq on public.tools_pass_records;
create policy tools_pass_hq on public.tools_pass_records
  for all to authenticated using (public.is_hq_admin()) with check (public.is_hq_admin());

drop policy if exists tools_pass_zone_read on public.tools_pass_records;
create policy tools_pass_zone_read on public.tools_pass_records
  for select to authenticated
  using (
    public.is_zone_admin()
    and exists (
      select 1 from public.registrations r
      where r.id = tools_pass_records.registration_id
        and r.zone_id = public.current_app_zone_id()
    )
  );

drop policy if exists bulk_upload_hq on public.bulk_upload_batches;
create policy bulk_upload_hq on public.bulk_upload_batches
  for all to authenticated using (public.is_hq_admin()) with check (public.is_hq_admin());

drop policy if exists bulk_upload_zone on public.bulk_upload_batches;
create policy bulk_upload_zone on public.bulk_upload_batches
  for all to authenticated
  using (public.is_zone_admin() and zone_id = public.current_app_zone_id())
  with check (public.is_zone_admin() and zone_id = public.current_app_zone_id());

grant select on public.zone_registration_capacity to authenticated;
grant select, insert, update on public.zone_registration_payments to authenticated;
grant select, insert, update on public.registration_allocations to authenticated;
grant select on public.registration_allocation_transactions to authenticated;
grant select, insert, update on public.tools_pass_records to authenticated;
grant select, insert, update on public.bulk_upload_batches to authenticated;
grant select, insert, update on public.bulk_upload_rows to authenticated;

create or replace function public.confirm_zone_registration_payment(
  p_actor_id uuid,
  p_payment_id uuid,
  p_allocated_spaces integer
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment public.zone_registration_payments%rowtype;
  v_capacity public.zone_registration_capacity%rowtype;
  v_allocation_id uuid;
  v_remaining_before integer;
begin
  if not exists (
    select 1 from public.user_profiles
    where id = p_actor_id and role = 'hq_admin' and is_active = true
  ) then
    raise exception 'Only an active HQ administrator can confirm zone payments'
      using errcode = '42501';
  end if;
  if p_allocated_spaces is null or p_allocated_spaces <= 0 then
    raise exception 'Allocated spaces must be greater than zero'
      using errcode = '22023';
  end if;

  select * into v_payment
  from public.zone_registration_payments
  where id = p_payment_id
  for update;
  if not found or v_payment.status <> 'pending' then
    raise exception 'This zone payment is no longer pending'
      using errcode = '22023';
  end if;

  select * into v_capacity
  from public.zone_registration_capacity
  where zone_id = v_payment.zone_id
  for update;
  if not found then
    insert into public.zone_registration_capacity(zone_id) values (v_payment.zone_id)
    returning * into v_capacity;
  end if;
  v_remaining_before := greatest(v_capacity.approved_spaces - v_capacity.used_spaces, 0);

  insert into public.registration_allocations(
    zone_id, payment_id, allocated_spaces, reference, amount_received, approved_by
  ) values (
    v_payment.zone_id, v_payment.id, p_allocated_spaces,
    v_payment.reference, v_payment.amount_received, p_actor_id
  ) returning id into v_allocation_id;

  update public.zone_registration_capacity
  set approved_spaces = approved_spaces + p_allocated_spaces,
      updated_at = now()
  where zone_id = v_payment.zone_id;

  insert into public.registration_allocation_transactions(
    zone_id, allocation_id, transaction_type, spaces_delta,
    balance_before, balance_after, actor_id, reference, metadata
  ) values (
    v_payment.zone_id, v_allocation_id, 'allocation', p_allocated_spaces,
    v_remaining_before,
    greatest(v_capacity.approved_spaces - v_capacity.used_spaces + p_allocated_spaces, 0),
    p_actor_id, v_payment.reference,
    jsonb_build_object('payment_id', v_payment.id, 'amount_received', v_payment.amount_received)
  );

  update public.zone_registration_payments
  set status = 'confirmed',
      confirmed_by = p_actor_id,
      confirmed_at = now()
  where id = p_payment_id;

  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (
    p_actor_id, 'zone_payment.confirmed', 'zone_registration_payment', p_payment_id,
    jsonb_build_object('allocated_spaces', p_allocated_spaces, 'zone_id', v_payment.zone_id)
  );

  return v_allocation_id;
end;
$$;

revoke all on function public.confirm_zone_registration_payment(uuid, uuid, integer) from public, anon, authenticated;
grant execute on function public.confirm_zone_registration_payment(uuid, uuid, integer) to authenticated, service_role;

create or replace function public.guard_registration_capacity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_capacity public.zone_registration_capacity%rowtype;
  v_balance_before integer;
  v_balance_after integer;
begin
  if tg_op = 'INSERT' then
    if new.payment_status is distinct from 'unpaid'
       or new.payment_submission_id is not null
       or new.payment_confirmed_at is not null then
      raise exception 'New registrations must begin unpaid and unconfirmed'
        using errcode = '42501';
    end if;
    return new;
  end if;

  if old.payment_status is distinct from new.payment_status then
    select * into v_capacity
    from public.zone_registration_capacity
    where zone_id = new.zone_id
    for update;

    if not found then
      insert into public.zone_registration_capacity(zone_id) values (new.zone_id)
      returning * into v_capacity;
    end if;

    v_balance_before := greatest(v_capacity.approved_spaces - v_capacity.used_spaces, 0);

    if old.payment_status = 'unpaid'
       and new.payment_status = 'paid'
       and new.payment_confirmed_at is not null then
      if v_balance_before < 1 then
        raise exception 'You have exhausted your approved registration allocation. Please contact HQ for additional spaces.'
          using errcode = '22023';
      end if;
      update public.zone_registration_capacity
      set used_spaces = used_spaces + 1, updated_at = now()
      where zone_id = new.zone_id;
      v_balance_after := v_balance_before - 1;
      insert into public.registration_allocation_transactions(
        zone_id, registration_id, transaction_type, spaces_delta,
        balance_before, balance_after, actor_id, reference, metadata
      ) values (
        new.zone_id, new.id, 'deduction', -1, v_balance_before, v_balance_after,
        auth.uid(), null, jsonb_build_object('payment_confirmed_at', new.payment_confirmed_at)
      );
    elsif old.payment_status = 'paid'
      and new.payment_status in ('unpaid', 'refunded') then
      update public.zone_registration_capacity
      set used_spaces = greatest(used_spaces - 1, 0), updated_at = now()
      where zone_id = new.zone_id;
      v_balance_after := greatest(v_balance_before + 1, 0);
      insert into public.registration_allocation_transactions(
        zone_id, registration_id, transaction_type, spaces_delta,
        balance_before, balance_after, actor_id, reference, metadata
      ) values (
        new.zone_id, new.id, 'reversal', 1, v_balance_before, v_balance_after,
        auth.uid(), null, jsonb_build_object('previous_status', old.payment_status, 'new_status', new.payment_status)
      );
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists registrations_capacity_guard on public.registrations;
create trigger registrations_capacity_guard
  before insert or update of payment_status, payment_confirmed_at on public.registrations
  for each row execute function public.guard_registration_capacity();

create or replace function public.tools_pass_approve(
  p_actor_id uuid,
  p_registration_ids uuid[],
  p_activation_available_at timestamptz default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
begin
  if not exists (
    select 1 from public.user_profiles
    where id = p_actor_id and role = 'hq_admin' and is_active = true
  ) then
    raise exception 'Only an active HQ administrator can manage Tools Pass'
      using errcode = '42501';
  end if;

  insert into public.tools_pass_records(
    registration_id, status, activation_available_at, approved_by, approved_at
  )
  select r.id, 'approved', p_activation_available_at, p_actor_id, now()
  from public.registrations r
  where r.id = any(p_registration_ids)
    and r.payment_status = 'paid'
  on conflict (registration_id) do update
  set status = 'approved',
      activation_available_at = excluded.activation_available_at,
      approved_by = excluded.approved_by,
      approved_at = excluded.approved_at,
      failed_reason = null,
      updated_at = now();

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.tools_pass_approve(uuid, uuid[], timestamptz) from public, anon, authenticated;
grant execute on function public.tools_pass_approve(uuid, uuid[], timestamptz) to authenticated, service_role;

create or replace function public.tools_pass_activate(
  p_actor_id uuid,
  p_registration_ids uuid[]
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_available_at timestamptz;
begin
  if not exists (
    select 1 from public.user_profiles
    where id = p_actor_id and role = 'hq_admin' and is_active = true
  ) then
    raise exception 'Only an active HQ administrator can activate Tools Pass'
      using errcode = '42501';
  end if;

  update public.tools_pass_records
  set status = 'activated',
      activated_by = p_actor_id,
      activated_at = now(),
      failed_reason = null,
      updated_at = now()
  where registration_id = any(p_registration_ids)
    and status = 'approved'
    and (activation_available_at is null or activation_available_at <= now())
    and exists (
      select 1 from public.registrations r
      where r.id = tools_pass_records.registration_id
        and r.payment_status = 'paid'
    );

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.tools_pass_activate(uuid, uuid[]) from public, anon, authenticated;
grant execute on function public.tools_pass_activate(uuid, uuid[]) to authenticated, service_role;

commit;
