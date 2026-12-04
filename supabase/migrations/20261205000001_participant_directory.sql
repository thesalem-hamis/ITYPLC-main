-- Participant directory + HQ bulk import support.
--
-- * registration_tickets: clients could not read tickets (RLS enabled with no
--   policy and no grant), so QR status was never visible in the app. Add
--   HQ/zone read policies and a select grant.
-- * public.participant_directory: a security-invoker view that joins
--   registrations with their zone, QR ticket and Tools Pass record so the
--   delegate table and CSV export can show real status in one query. Row Level
--   Security on the underlying tables still applies to the caller.
-- * import_registrations(..., p_zone_id): an overload that lets an HQ
--   administrator import into a chosen zone. Zone administrators keep using
--   the original 5-argument function and can only ever import into their own
--   zone.

begin;

-- ---------------------------------------------------------------------------
-- registration_tickets read access
-- ---------------------------------------------------------------------------

alter table public.registration_tickets enable row level security;

drop policy if exists registration_tickets_hq_read on public.registration_tickets;
create policy registration_tickets_hq_read
  on public.registration_tickets
  for select
  to authenticated
  using (public.is_hq_admin());

drop policy if exists registration_tickets_zone_read on public.registration_tickets;
create policy registration_tickets_zone_read
  on public.registration_tickets
  for select
  to authenticated
  using (
    public.is_zone_admin()
    and exists (
      select 1
      from public.registrations r
      where r.id = registration_tickets.registration_id
        and r.zone_id = public.current_app_zone_id()
    )
  );

grant select on public.registration_tickets to authenticated;

-- ---------------------------------------------------------------------------
-- participant_directory view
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

-- ---------------------------------------------------------------------------
-- HQ bulk import overload
-- ---------------------------------------------------------------------------

create or replace function public.import_registrations(
  p_file_name       text,
  p_rows            jsonb,
  p_rows_in_file    integer,
  p_rows_rejected   integer,
  p_rows_skipped    integer,
  p_zone_id         uuid
)
returns table (batch_id uuid, rows_imported integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_role  text;
  v_zone  uuid;
  v_batch uuid;
  v_count integer;
begin
  v_role := public.current_app_role();

  if v_role = 'hq_admin' then
    if p_zone_id is null then
      raise exception 'Choose a zone for this import' using errcode = '22023';
    end if;
    if not exists (
      select 1 from public.zones z where z.id = p_zone_id and z.is_active = true
    ) then
      raise exception 'The selected zone is not available' using errcode = '22023';
    end if;
    v_zone := p_zone_id;
  elsif v_role = 'zone_admin' then
    v_zone := public.current_app_zone_id();
    if v_zone is null then
      raise exception 'Your account is not linked to a zone' using errcode = '42501';
    end if;
    if p_zone_id is not null and p_zone_id is distinct from v_zone then
      raise exception 'You can only import into your own zone' using errcode = '42501';
    end if;
  else
    raise exception 'Only administrators can import registrations' using errcode = '42501';
  end if;

  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) = 0 then
    raise exception 'No rows to import' using errcode = '22023';
  end if;
  if jsonb_array_length(p_rows) > 1000 then
    raise exception 'An import is limited to 1000 rows' using errcode = '22023';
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
         v_zone, 'registered', 'unpaid'::public.payment_status, 'zone_bulk_upload'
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
                             'registration_source', 'zone_bulk_upload', 'zone_id', v_zone));

  return query select v_batch, v_count;
end;
$$;

revoke all on function public.import_registrations(text, jsonb, integer, integer, integer, uuid) from public, anon;
grant execute on function public.import_registrations(text, jsonb, integer, integer, integer, uuid) to authenticated;

-- Keep the original 5-argument entry point in step: imported delegates must
-- always start unpaid, regardless of what the uploaded file reported.
create or replace function public.import_registrations(
  p_file_name       text,
  p_rows            jsonb,
  p_rows_in_file    integer,
  p_rows_rejected   integer,
  p_rows_skipped    integer
)
returns table (batch_id uuid, rows_imported integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_zone  uuid;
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
         v_zone, 'registered', 'unpaid'::public.payment_status, 'zone_bulk_upload'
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
                             'registration_source', 'zone_bulk_upload'));

  return query select v_batch, v_count;
end;
$$;

revoke all on function public.import_registrations(text, jsonb, integer, integer, integer) from public, anon;
grant execute on function public.import_registrations(text, jsonb, integer, integer, integer) to authenticated;

commit;