-- KingsPass export tracking, direct SP allocation, and zone analytics.
--
-- Reuses existing tables (registrations, zones, zone_registration_capacity,
-- registration_allocations, registration_allocation_transactions,
-- export_batches/export_rows) and the guard_registration_capacity() trigger.

begin;

-- ---------------------------------------------------------------------------
-- 1. Per-delegate KingsPass status
-- ---------------------------------------------------------------------------

alter table public.registrations
  add column if not exists kingspass_status text not null default 'not_exported'
    check (kingspass_status in ('not_exported', 'pending', 'success')),
  add column if not exists kingspass_exported_at timestamptz;

alter table public.export_rows
  add column if not exists registration_id uuid references public.registrations(id) on delete set null;

create table if not exists public.kingspass_status_history (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete cascade,
  previous_status text not null,
  new_status text not null,
  note text,
  actor_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists kingspass_status_history_registration_idx
  on public.kingspass_status_history(registration_id, created_at desc);

alter table public.kingspass_status_history enable row level security;

drop policy if exists kingspass_history_hq on public.kingspass_status_history;
create policy kingspass_history_hq on public.kingspass_status_history
  for all to authenticated using (public.is_hq_admin()) with check (public.is_hq_admin());

drop policy if exists kingspass_history_zone_read on public.kingspass_status_history;
create policy kingspass_history_zone_read on public.kingspass_status_history
  for select to authenticated
  using (
    public.is_zone_admin()
    and exists (
      select 1 from public.registrations r
      where r.id = kingspass_status_history.registration_id
        and r.zone_id = public.current_app_zone_id()
    )
  );

grant select, insert on public.kingspass_status_history to authenticated;

-- ---------------------------------------------------------------------------
-- 2. HQ: set KingsPass status (pending / success) for delegates
-- ---------------------------------------------------------------------------

create or replace function public.set_kingspass_status(
  p_actor_id         uuid,
  p_registration_ids uuid[],
  p_status           text,
  p_note             text default null
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_count integer;
  v_id    uuid;
  v_previous text;
begin
  if not exists (
    select 1 from public.user_profiles
    where id = p_actor_id and role = 'hq_admin' and is_active = true
  ) then
    raise exception 'Only an active HQ administrator can update KingsPass status'
      using errcode = '42501';
  end if;

  if p_status not in ('pending', 'success') then
    raise exception 'KingsPass status must be pending or success' using errcode = '22023';
  end if;

  if p_registration_ids is null or cardinality(p_registration_ids) = 0 then
    raise exception 'Select at least one delegate' using errcode = '22023';
  end if;

  foreach v_id in array p_registration_ids loop
    select kingspass_status into v_previous
    from public.registrations
    where id = v_id
    for update;
    if not found then
      raise exception 'A selected delegate could not be found' using errcode = '22023';
    end if;

    update public.registrations
    set kingspass_status = p_status,
        kingspass_exported_at = case
          when p_status = 'pending' and kingspass_exported_at is null then now()
          else kingspass_exported_at
        end
    where id = v_id;

    insert into public.kingspass_status_history(registration_id, previous_status, new_status, note, actor_id)
    values (v_id, v_previous, p_status, nullif(btrim(coalesce(p_note, '')), ''), p_actor_id);
  end loop;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.set_kingspass_status(uuid, uuid[], text, text) from public, anon;
grant execute on function public.set_kingspass_status(uuid, uuid[], text, text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 3. HQ: allocate registration spaces (SPs) directly to a zone
-- ---------------------------------------------------------------------------

create or replace function public.allocate_zone_spaces(
  p_actor_id  uuid,
  p_zone_id   uuid,
  p_spaces    integer,
  p_reference text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_capacity public.zone_registration_capacity%rowtype;
  v_allocation_id uuid;
  v_remaining_before integer;
begin
  if not exists (
    select 1 from public.user_profiles
    where id = p_actor_id and role = 'hq_admin' and is_active = true
  ) then
    raise exception 'Only an active HQ administrator can allocate spaces'
      using errcode = '42501';
  end if;

  if p_spaces is null or p_spaces <= 0 then
    raise exception 'Allocated spaces must be greater than zero' using errcode = '22023';
  end if;

  if not exists (select 1 from public.zones z where z.id = p_zone_id and z.is_active = true) then
    raise exception 'The selected zone is not available' using errcode = '22023';
  end if;

  if p_reference is not null and length(btrim(p_reference)) > 0 then
    if exists (
      select 1 from public.registration_allocations a
      where a.zone_id = p_zone_id and a.reference = btrim(p_reference)
    ) then
      raise exception 'An allocation with this reference already exists for this zone'
        using errcode = '23505';
    end if;
  end if;

  select * into v_capacity
  from public.zone_registration_capacity
  where zone_id = p_zone_id
  for update;
  if not found then
    insert into public.zone_registration_capacity(zone_id) values (p_zone_id)
    returning * into v_capacity;
  end if;

  v_remaining_before := greatest(v_capacity.approved_spaces - v_capacity.used_spaces, 0);

  insert into public.registration_allocations(
    zone_id, allocated_spaces, reference, approved_by
  ) values (
    p_zone_id, p_spaces, nullif(btrim(coalesce(p_reference, '')), ''), p_actor_id
  ) returning id into v_allocation_id;

  update public.zone_registration_capacity
  set approved_spaces = approved_spaces + p_spaces,
      updated_at = now()
  where zone_id = p_zone_id;

  insert into public.registration_allocation_transactions(
    zone_id, allocation_id, transaction_type, spaces_delta,
    balance_before, balance_after, actor_id, reference, metadata
  ) values (
    p_zone_id, v_allocation_id, 'allocation', p_spaces,
    v_remaining_before,
    greatest(v_capacity.approved_spaces - v_capacity.used_spaces + p_spaces, 0),
    p_actor_id, nullif(btrim(coalesce(p_reference, '')), ''),
    jsonb_build_object('approved_spaces', v_capacity.approved_spaces + p_spaces)
  );

  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (
    p_actor_id, 'allocation.created', 'zone_allocation', v_allocation_id,
    jsonb_build_object('zone_id', p_zone_id, 'spaces', p_spaces, 'reference', p_reference)
  );

  return v_allocation_id;
end;
$$;

revoke all on function public.allocate_zone_spaces(uuid, uuid, integer, text) from public, anon;
grant execute on function public.allocate_zone_spaces(uuid, uuid, integer, text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- 4. Zone analytics overview (security invoker: RLS still applies)
-- ---------------------------------------------------------------------------

drop view if exists public.zone_analytics_overview;

create view public.zone_analytics_overview
with (security_invoker = true) as
select
  z.id as zone_id,
  z.name as zone_name,
  z.zone_id_code,
  z.is_activated,
  count(r.id) as total_registered,
  count(r.id) filter (where r.payment_status = 'paid') as paid,
  count(r.id) filter (where r.payment_status = 'unpaid') as unpaid,
  count(r.id) filter (where r.registration_status = 'pending') as pending,
  count(r.id) filter (where r.registration_status = 'cancelled') as cancelled,
  count(r.id) filter (where r.designation = 'Zonal Manager') as zone_managers,
  count(r.id) filter (where r.designation = 'Cell Leader') as cell_leaders
from public.zones z
left join public.registrations r on r.zone_id = z.id
where public.is_hq_admin()
   or (public.is_zone_admin() and z.id = public.current_app_zone_id())
group by z.id, z.name, z.zone_id_code, z.is_activated;

grant select on public.zone_analytics_overview to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Recreate participant_directory with KingsPass columns
-- ---------------------------------------------------------------------------

drop view if exists public.participant_directory;

create view public.participant_directory
with (security_invoker = true) as
select
  r.id,
  r.first_name,
  r.surname,
  r.title,
  r.designation,
  r.age_group,
  r.email,
  r.phone,
  r.country,
  r.kingschat_username,
  r.registration_source,
  r.registration_status,
  r.payment_status,
  r.kingspass_status,
  r.kingspass_exported_at,
  r.created_at,
  r.zone_id,
  z.name as zone_name,
  case when t.registration_id is null then 'pending' else 'issued' end as qr_status,
  coalesce(tp.status, 'pending') as tools_pass_status
from public.registrations r
join public.zones z on z.id = r.zone_id
left join public.registration_tickets t on t.registration_id = r.id
left join public.tools_pass_records tp on tp.registration_id = r.id;

grant select on public.participant_directory to authenticated;

commit;