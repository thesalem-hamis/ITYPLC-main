begin;

alter table public.registrations
  add column if not exists payment_submission_id uuid,
  add column if not exists payment_confirmed_at timestamptz;

create table if not exists public.payment_submissions (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.zones(id) on delete restrict,
  submitted_by uuid not null references auth.users(id) on delete restrict,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed')),
  expected_amount numeric(12, 2) not null default 0
    check (expected_amount >= 0),
  amount_received numeric(12, 2) not null
    check (amount_received >= 0),
  reference text,
  evidence_path text not null,
  correction_note text,
  correction_requested_at timestamptz,
  confirmed_by uuid references auth.users(id) on delete set null,
  confirmed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint payment_submissions_confirmation_check check (
    (status = 'confirmed' and confirmed_by is not null and confirmed_at is not null)
    or (status = 'pending' and confirmed_by is null and confirmed_at is null)
  )
);

create table if not exists public.payment_submission_participants (
  id uuid primary key default gen_random_uuid(),
  submission_id uuid not null references public.payment_submissions(id) on delete cascade,
  registration_id uuid not null references public.registrations(id) on delete restrict,
  fee_amount integer not null check (fee_amount >= 0),
  is_active boolean not null default true,
  submitted_email_sent_at timestamptz,
  submitted_email_error text,
  confirmed_email_sent_at timestamptz,
  confirmed_email_error text,
  created_at timestamptz not null default now()
);

create unique index if not exists payment_submission_participants_one_active
  on public.payment_submission_participants(registration_id)
  where is_active;

create index if not exists payment_submissions_zone_created
  on public.payment_submissions(zone_id, created_at desc);

create index if not exists payment_submission_participants_batch
  on public.payment_submission_participants(submission_id, is_active);

alter table public.registrations
  drop constraint if exists registrations_payment_submission_id_fkey;

alter table public.registrations
  add constraint registrations_payment_submission_id_fkey
  foreign key (payment_submission_id)
  references public.payment_submissions(id)
  on delete set null;

create table if not exists public.registration_tickets (
  registration_id uuid primary key references public.registrations(id) on delete cascade,
  ticket_token text not null unique default encode(gen_random_bytes(32), 'hex'),
  issued_at timestamptz not null default now(),
  email_sent_at timestamptz,
  email_error text
);

with legacy_unconfirmed as (
  update public.registrations
  set payment_status = 'unpaid',
      payment_submission_id = null,
      payment_confirmed_at = null
  where payment_status = 'paid'
    and payment_confirmed_at is null
  returning id
)
insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
select null, 'payment.legacy_unconfirmed_reset', 'registration', id,
       jsonb_build_object('reason', 'Legacy paid status had no Super Admin verification record')
from legacy_unconfirmed;

alter table public.payment_submissions enable row level security;
alter table public.payment_submission_participants enable row level security;
alter table public.registration_tickets enable row level security;

drop policy if exists payment_submissions_hq_read on public.payment_submissions;
create policy payment_submissions_hq_read
  on public.payment_submissions
  for select
  to authenticated
  using (public.is_hq_admin());

drop policy if exists payment_submissions_zone_read on public.payment_submissions;
create policy payment_submissions_zone_read
  on public.payment_submissions
  for select
  to authenticated
  using (
    public.is_zone_admin()
    and zone_id = public.current_app_zone_id()
  );

drop policy if exists payment_submission_participants_hq_read on public.payment_submission_participants;
create policy payment_submission_participants_hq_read
  on public.payment_submission_participants
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.payment_submissions ps
      where ps.id = payment_submission_participants.submission_id
        and public.is_hq_admin()
    )
  );

drop policy if exists payment_submission_participants_zone_read on public.payment_submission_participants;
create policy payment_submission_participants_zone_read
  on public.payment_submission_participants
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.payment_submissions ps
      where ps.id = payment_submission_participants.submission_id
        and ps.zone_id = public.current_app_zone_id()
        and public.is_zone_admin()
    )
  );

grant select on public.payment_submissions to authenticated;
grant select on public.payment_submission_participants to authenticated;
grant all on public.payment_submissions to service_role;
grant all on public.payment_submission_participants to service_role;
grant all on public.registration_tickets to service_role;

drop trigger if exists payment_submissions_updated_at on public.payment_submissions;
create trigger payment_submissions_updated_at
  before update on public.payment_submissions
  for each row execute function public.update_updated_at_column();

create or replace function public.registration_fee(p_designation text)
returns integer
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case p_designation
    when 'Zonal Manager' then 25
    when 'Love World Graduate Network Coordinator/Leader' then 25
    when 'Inner City Missions for Youth Coordinator/Leader' then 25
    when 'Group Pastor' then 20
    when 'Teens Church Pastor' then 20
    when 'Youth Church Pastor' then 20
    when 'Teens Church Coordinator' then 20
    when 'Youth Church Coordinator' then 20
    when 'TeeVo Club President' then 10
    when 'TeeVo Club Leader/Executive' then 10
    when 'Royalties Fellowship Leader' then 10
    when 'Cell Leader' then 10
    when 'Nominated Delegate' then 5
    else null
  end;
$$;

revoke all on function public.registration_fee(text) from public, anon, authenticated;
grant execute on function public.registration_fee(text) to service_role;

create or replace function public.submit_zone_payment_batch(
  p_actor_id uuid,
  p_registration_ids uuid[],
  p_amount_received numeric,
  p_reference text,
  p_evidence_path text,
  p_submission_id uuid default null
)
returns table (submission_id uuid, expected_amount numeric, participant_count integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_zone_id uuid;
  v_submission_id uuid;
  v_requested integer;
  v_count integer;
  v_missing_fee integer;
  v_expected numeric;
  v_status text;
  v_correction_requested_at timestamptz;
begin
  select up.zone_id into v_zone_id
  from public.user_profiles up
  where up.id = p_actor_id
    and up.role = 'zone_admin'
    and up.is_active = true;

  if v_zone_id is null then
    raise exception 'Only an active zone administrator can submit a payment batch'
      using errcode = '42501';
  end if;

  if p_registration_ids is null or cardinality(p_registration_ids) = 0 then
    raise exception 'Select at least one participant' using errcode = '22023';
  end if;
  if cardinality(p_registration_ids) > 500 then
    raise exception 'A payment batch is limited to 500 participants' using errcode = '22023';
  end if;
  select count(distinct x)::integer into v_requested
  from unnest(p_registration_ids) as ids(x);
  if v_requested <> cardinality(p_registration_ids) then
    raise exception 'A participant can only appear once in a payment batch' using errcode = '22023';
  end if;

  if p_amount_received is null
     or p_amount_received < 0
     or p_amount_received > 9999999999.99
     or p_amount_received <> round(p_amount_received, 2) then
    raise exception 'Enter a valid amount received' using errcode = '22023';
  end if;
  if length(btrim(coalesce(p_reference, ''))) > 200 then
    raise exception 'Payment reference is too long' using errcode = '22023';
  end if;
  if p_evidence_path is null
     or left(p_evidence_path, length(v_zone_id::text) + 1) <> (v_zone_id::text || '/') then
    raise exception 'Payment evidence must be uploaded to your zone folder' using errcode = '42501';
  end if;

  if p_submission_id is not null then
    select ps.status, ps.correction_requested_at
      into v_status, v_correction_requested_at
    from public.payment_submissions ps
    where ps.id = p_submission_id
      and ps.zone_id = v_zone_id
    for update;

    if not found or v_status <> 'pending' or v_correction_requested_at is null then
      raise exception 'This payment submission is not awaiting correction'
        using errcode = '42501';
    end if;
    v_submission_id := p_submission_id;
  end if;

  perform 1
  from public.registrations r
  where r.id = any(p_registration_ids)
    and r.zone_id = v_zone_id
    and r.registration_status = 'registered'
    and (
      r.payment_status = 'unpaid'
      or (r.payment_status = 'paid' and r.payment_confirmed_at is null)
    )
    and (r.payment_submission_id is null or r.payment_submission_id = p_submission_id)
  order by r.id
  for update;

  select
    count(*)::integer,
    count(*) filter (where public.registration_fee(r.designation) is null)::integer,
    coalesce(sum(public.registration_fee(r.designation)), 0)
  into v_count, v_missing_fee, v_expected
  from public.registrations r
  where r.id = any(p_registration_ids)
    and r.zone_id = v_zone_id
    and r.registration_status = 'registered'
    and (
      r.payment_status = 'unpaid'
      or (r.payment_status = 'paid' and r.payment_confirmed_at is null)
    )
    and (r.payment_submission_id is null or r.payment_submission_id = p_submission_id);

  if v_count <> v_requested then
    raise exception 'Some selected participants are unavailable, already confirmed, or in another pending batch'
      using errcode = '22023';
  end if;
  if v_missing_fee > 0 then
    raise exception 'A selected participant has no approved registration fee'
      using errcode = '22023';
  end if;

  if v_submission_id is null then
    insert into public.payment_submissions (
      zone_id, submitted_by, amount_received, expected_amount, reference, evidence_path
    )
    values (
      v_zone_id, p_actor_id, p_amount_received, v_expected,
      nullif(btrim(coalesce(p_reference, '')), ''), p_evidence_path
    )
    returning id into v_submission_id;
  else
    update public.registrations
    set payment_submission_id = null
    where payment_submission_id = v_submission_id
      and not (id = any(p_registration_ids));

    update public.payment_submission_participants
    set is_active = false
    where payment_submission_participants.submission_id = v_submission_id
      and is_active;

    update public.payment_submissions
    set submitted_by = p_actor_id,
        amount_received = p_amount_received,
        expected_amount = v_expected,
        reference = nullif(btrim(coalesce(p_reference, '')), ''),
        evidence_path = p_evidence_path,
        correction_note = null,
        correction_requested_at = null
    where id = v_submission_id;
  end if;

  insert into public.payment_submission_participants (
    submission_id, registration_id, fee_amount
  )
  select v_submission_id, r.id, public.registration_fee(r.designation)
  from public.registrations r
  where r.id = any(p_registration_ids)
    and r.zone_id = v_zone_id;

  update public.registrations
  set payment_status = 'unpaid',
      payment_submission_id = v_submission_id
  where id = any(p_registration_ids)
    and zone_id = v_zone_id;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (
    p_actor_id,
    case when p_submission_id is null then 'payment.submitted' else 'payment.corrected' end,
    'payment_submission',
    v_submission_id,
    jsonb_build_object(
      'participant_count', v_count,
      'amount_received', p_amount_received,
      'expected_amount', v_expected
    )
  );

  return query select v_submission_id, v_expected, v_count;
end;
$$;

revoke all on function public.submit_zone_payment_batch(uuid, uuid[], numeric, text, text, uuid)
  from public, anon, authenticated;
grant execute on function public.submit_zone_payment_batch(uuid, uuid[], numeric, text, text, uuid)
  to service_role;

create or replace function public.request_payment_correction(
  p_actor_id uuid,
  p_submission_id uuid,
  p_reason text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.user_profiles up
    where up.id = p_actor_id and up.role = 'hq_admin' and up.is_active = true
  ) then
    raise exception 'Only an active HQ administrator can request a correction'
      using errcode = '42501';
  end if;
  if length(btrim(coalesce(p_reason, ''))) not between 1 and 500 then
    raise exception 'A correction reason between 1 and 500 characters is required'
      using errcode = '22023';
  end if;

  update public.payment_submissions
  set correction_note = btrim(p_reason),
      correction_requested_at = now()
  where id = p_submission_id
    and status = 'pending';

  if not found then
    raise exception 'This payment submission is no longer pending' using errcode = '22023';
  end if;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (p_actor_id, 'payment.correction_requested', 'payment_submission', p_submission_id,
          jsonb_build_object('reason', btrim(p_reason)));
end;
$$;

revoke all on function public.request_payment_correction(uuid, uuid, text)
  from public, anon, authenticated;
grant execute on function public.request_payment_correction(uuid, uuid, text)
  to service_role;

drop function if exists public.confirm_payment_submission(uuid, uuid);

create function public.confirm_payment_submission(
  p_actor_id uuid,
  p_submission_id uuid,
  p_evidence_verified boolean
)
returns table (
  registration_id uuid,
  ticket_token text,
  email text,
  first_name text,
  surname text,
  title text,
  zone_name text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_submission public.payment_submissions%rowtype;
  v_registration_ids uuid[];
  v_now timestamptz := now();
  v_updated integer;
begin
  if not exists (
    select 1 from public.user_profiles up
    where up.id = p_actor_id and up.role = 'hq_admin' and up.is_active = true
  ) then
    raise exception 'Only an active HQ administrator can confirm payment'
      using errcode = '42501';
  end if;
  if p_evidence_verified is distinct from true then
    raise exception 'Independently verify the payment evidence before confirming'
      using errcode = '22023';
  end if;

  select * into v_submission
  from public.payment_submissions ps
  where ps.id = p_submission_id
  for update;

  if not found or v_submission.status <> 'pending' then
    raise exception 'This payment submission is no longer pending' using errcode = '22023';
  end if;
  if v_submission.correction_requested_at is not null then
    raise exception 'This payment submission is awaiting a zone correction'
      using errcode = '22023';
  end if;
  if v_submission.amount_received <> v_submission.expected_amount then
    raise exception 'Payment discrepancy: expected % Espees but received % Espees',
      v_submission.expected_amount, v_submission.amount_received
      using errcode = '22023';
  end if;

  select array_agg(sp.registration_id order by sp.registration_id)
  into v_registration_ids
  from public.payment_submission_participants sp
  where sp.submission_id = p_submission_id and sp.is_active;

  if coalesce(cardinality(v_registration_ids), 0) = 0 then
    raise exception 'This payment submission has no active participants' using errcode = '22023';
  end if;
  perform 1
  from public.registrations r
  where r.id = any(v_registration_ids)
  order by r.id
  for update;

  if exists (
    select 1
    from public.payment_submission_participants sp
    join public.registrations r on r.id = sp.registration_id
    where sp.submission_id = p_submission_id
      and sp.is_active
      and (
        r.payment_submission_id is distinct from p_submission_id
        or r.payment_status <> 'unpaid'
        or r.payment_confirmed_at is not null
      )
  ) then
    raise exception 'Participants changed after this batch was submitted; request a correction'
      using errcode = '22023';
  end if;

  update public.registrations
  set payment_status = 'paid',
      payment_submission_id = null,
      payment_confirmed_at = v_now
  where id = any(v_registration_ids)
    and payment_submission_id = p_submission_id
    and payment_status = 'unpaid'
    and payment_confirmed_at is null;
  get diagnostics v_updated = row_count;
  if v_updated <> cardinality(v_registration_ids) then
    raise exception 'Some participants could not be confirmed; no payment was applied'
      using errcode = '22023';
  end if;

  insert into public.registration_tickets (registration_id)
  select unnest(v_registration_ids);

  update public.payment_submission_participants
  set is_active = false,
      confirmed_email_error = null,
      confirmed_email_sent_at = null
  where submission_id = p_submission_id and is_active;

  update public.payment_submissions
  set status = 'confirmed',
      confirmed_by = p_actor_id,
      confirmed_at = v_now,
      correction_note = null,
      correction_requested_at = null
  where id = p_submission_id;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (
    p_actor_id, 'payment.confirmed', 'payment_submission', p_submission_id,
    jsonb_build_object(
      'participant_count', cardinality(v_registration_ids),
      'amount_received', v_submission.amount_received,
      'evidence_independently_verified', p_evidence_verified
    )
  );

  return query
  select r.id, t.ticket_token, coalesce(r.email, r.guardian_email)::text, r.first_name, r.surname, r.title, z.name
  from public.registrations r
  join public.registration_tickets t on t.registration_id = r.id
  join public.zones z on z.id = r.zone_id
  where r.id = any(v_registration_ids)
  order by r.surname, r.first_name;
end;
$$;

revoke all on function public.confirm_payment_submission(uuid, uuid, boolean)
  from public, anon, authenticated;
grant execute on function public.confirm_payment_submission(uuid, uuid, boolean)
  to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'payment-evidence',
  'payment-evidence',
  false,
  10485760,
  array['application/pdf', 'image/jpeg', 'image/png']
)
on conflict (id) do update
set name = excluded.name,
    public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists payment_evidence_zone_upload on storage.objects;
create policy payment_evidence_zone_upload
  on storage.objects
  for insert
  to authenticated
  with check (
    bucket_id = 'payment-evidence'
    and public.is_zone_admin()
    and (storage.foldername(name))[1] = public.current_app_zone_id()::text
  );

drop policy if exists payment_evidence_zone_read on storage.objects;
create policy payment_evidence_zone_read
  on storage.objects
  for select
  to authenticated
  using (
    bucket_id = 'payment-evidence'
    and (
      public.is_hq_admin()
      or (
        public.is_zone_admin()
        and (storage.foldername(name))[1] = public.current_app_zone_id()::text
      )
    )
  );

drop policy if exists registrations_zone_update on public.registrations;
revoke update on public.registrations from anon, authenticated;
revoke update (payment_status, payment_submission_id, payment_confirmed_at)
  on public.registrations from anon, authenticated;
grant update (email) on public.registrations to authenticated;

drop policy if exists registrations_zone_contact_update on public.registrations;
create policy registrations_zone_contact_update
  on public.registrations
  for update
  to authenticated
  using (
    public.is_hq_admin()
    or (
      public.is_zone_admin()
      and zone_id = public.current_app_zone_id()
    )
  )
  with check (
    (
      public.is_hq_admin()
      or (
        public.is_zone_admin()
        and zone_id = public.current_app_zone_id()
      )
    )
    and (
      email is null
      or (
        length(btrim(email)) between 3 and 254
        and email ~* '^[^[:space:]@]+@[^[:space:]@]+[.][^[:space:]@]+$'
      )
    )
  );

create or replace function public.guard_registration_payment_insert()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.payment_status is distinct from 'unpaid'
     or new.payment_submission_id is not null
     or new.payment_confirmed_at is not null then
    raise exception 'New registrations must begin unpaid and unconfirmed'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

drop trigger if exists registrations_payment_insert_guard on public.registrations;
create trigger registrations_payment_insert_guard
  before insert on public.registrations
  for each row execute function public.guard_registration_payment_insert();

drop policy if exists registrations_public_insert on public.registrations;
create policy registrations_public_insert
  on public.registrations
  for insert
  to anon, authenticated
  with check (
    registration_status = 'registered'
    and payment_status = 'unpaid'
    and payment_submission_id is null
    and payment_confirmed_at is null
    and registration_source = 'public'
    and exists (
      select 1
      from public.zones z
      where z.id = zone_id
        and z.is_active = true
    )
  );

drop policy if exists registrations_zone_insert on public.registrations;
create policy registrations_zone_insert
  on public.registrations
  for insert
  to authenticated
  with check (
    public.is_zone_admin()
    and zone_id = public.current_app_zone_id()
    and registration_source = 'zone_ui'
    and registration_status = 'registered'
    and length(trim(first_name)) between 1 and 60
    and length(trim(surname)) between 1 and 60
    and length(trim(coalesce(kingschat_username, ''))) between 1 and 50
    and designation in (
      'Zonal Manager', 'Group Pastor', 'Teens Church Pastor', 'Youth Church Pastor',
      'Love World Graduate Network Coordinator/Leader',
      'Inner City Missions for Youth Coordinator/Leader',
      'Teens Church Coordinator', 'Youth Church Coordinator', 'TeeVo Club President',
      'TeeVo Club Leader/Executive', 'Royalties Fellowship Leader', 'Cell Leader',
      'Nominated Delegate'
    )
    and title in ('Brother', 'Sister', 'Pastor', 'Deacon', 'Deaconess')
    and age_group in ('13–18', '19–25', '26–35', '36–above')
    and payment_status = 'unpaid'
    and payment_submission_id is null
    and payment_confirmed_at is null
  );

create or replace function public.import_registrations(
  p_file_name text,
  p_rows jsonb,
  p_rows_in_file integer,
  p_rows_rejected integer,
  p_rows_skipped integer
)
returns table (batch_id uuid, rows_imported integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_zone uuid;
  v_batch uuid;
  v_count integer;
begin
  if public.current_app_role() is distinct from 'zone_admin' then
    raise exception 'Only zone admins can import registrations' using errcode = '42501';
  end if;
  v_zone := public.current_app_zone_id();
  if v_zone is null then
    raise exception 'Your account is not linked to a zone' using errcode = '42501';
  end if;
  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) = 0 then
    raise exception 'No rows to import' using errcode = '22023';
  end if;
  if jsonb_array_length(p_rows) > 1000 then
    raise exception 'An import is limited to 1000 rows' using errcode = '22023';
  end if;
  if exists (
    select 1
    from jsonb_array_elements(p_rows) as row_data(j)
    where jsonb_typeof(row_data.j) is distinct from 'object'
       or row_data.j ->> 'payment_status' not in ('paid', 'unpaid')
  ) then
    raise exception 'Every imported row must include a valid payment report' using errcode = '22023';
  end if;
  v_count := jsonb_array_length(p_rows);

  insert into public.import_batches
    (zone_id, actor_id, source, file_name, status, total_rows, valid_rows, error_rows, imported_rows, completed_at)
  values
    (v_zone, auth.uid(), 'csv_upload', left(btrim(coalesce(p_file_name, '')), 200), 'completed',
     greatest(p_rows_in_file, v_count), v_count, greatest(p_rows_rejected, 0), v_count, now())
  returning id into v_batch;

  insert into public.registrations
    (first_name, surname, kingschat_username, designation, title, age_group,
     zone_id, registration_status, payment_status, registration_source)
  select r.j ->> 'first_name', r.j ->> 'surname', r.j ->> 'kingschat_username',
         r.j ->> 'designation', r.j ->> 'title', r.j ->> 'age_range',
         v_zone, 'registered', 'unpaid', 'zone_bulk_upload'
  from jsonb_array_elements(p_rows) as r(j);

  insert into public.import_rows
    (batch_id, row_number, first_name, surname, kingschat_username, designation, title,
     age_group, zone_id, payment_status, registration_source, status)
  select v_batch, r.ordinality, r.j ->> 'first_name', r.j ->> 'surname', r.j ->> 'kingschat_username',
         r.j ->> 'designation', r.j ->> 'title', r.j ->> 'age_range', v_zone,
         r.j ->> 'payment_status', 'zone_bulk_upload', 'imported'
  from jsonb_array_elements(p_rows) with ordinality as r(j, ordinality);

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), 'import.completed', 'import_batch', v_batch,
          jsonb_build_object('rows_imported', v_count, 'rows_rejected', greatest(p_rows_rejected, 0),
                             'rows_skipped_duplicates', greatest(p_rows_skipped, 0),
                             'registration_source', 'zone_bulk_upload',
                             'payment_status', 'unpaid'));

  return query select v_batch, v_count;
end;
$$;

revoke all on function public.import_registrations(text, jsonb, integer, integer, integer)
  from public, anon;
grant execute on function public.import_registrations(text, jsonb, integer, integer, integer)
  to authenticated;

commit;
