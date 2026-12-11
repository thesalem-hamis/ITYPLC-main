begin;

-- ---------------------------------------------------------------------------
-- Bulk upload template v2: Surname, Name, Title, Designation, KingsChat
-- Username, Phone Number, Age Range. There is no payment status column:
-- imported delegates always start unpaid (payment only happens through the
-- voucher-backed submission flow). Phone numbers are now captured on both
-- registrations and the import_rows audit copy, and both import overloads
-- reject rows without a phone number.
-- ---------------------------------------------------------------------------

alter table public.import_rows
  add column if not exists phone text;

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
  if exists (
    select 1
    from jsonb_array_elements(p_rows) as row_data(j)
    where jsonb_typeof(row_data.j) is distinct from 'object'
       or coalesce(btrim(row_data.j ->> 'phone'), '') = ''
  ) then
    raise exception 'Every imported row must include a phone number' using errcode = '22023';
  end if;

  insert into public.import_batches
    (zone_id, actor_id, source, file_name, status, total_rows, valid_rows, error_rows, imported_rows, completed_at)
  values
    (v_zone, auth.uid(), 'csv_upload', left(btrim(coalesce(p_file_name, '')), 200), 'completed',
     greatest(p_rows_in_file, v_count), v_count, greatest(p_rows_rejected, 0), v_count, now())
  returning id into v_batch;

  insert into public.registrations
    (first_name, surname, kingschat_username, designation, title, age_group, phone,
     zone_id, registration_status, payment_status, registration_source)
  select r.j ->> 'first_name', r.j ->> 'surname', r.j ->> 'kingschat_username',
         r.j ->> 'designation', r.j ->> 'title', r.j ->> 'age_range', r.j ->> 'phone',
         v_zone, 'registered', 'unpaid'::public.payment_status, 'zone_bulk_upload'
  from jsonb_array_elements(p_rows) as r(j);

  insert into public.import_rows
    (batch_id, row_number, first_name, surname, kingschat_username, designation, title,
     age_group, phone, zone_id, payment_status, registration_source, status)
  select v_batch, r.ordinality, r.j ->> 'first_name', r.j ->> 'surname', r.j ->> 'kingschat_username',
         r.j ->> 'designation', r.j ->> 'title', r.j ->> 'age_range', r.j ->> 'phone', v_zone,
         'unpaid', 'zone_bulk_upload', 'imported'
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
  if exists (
    select 1
    from jsonb_array_elements(p_rows) as row_data(j)
    where jsonb_typeof(row_data.j) is distinct from 'object'
       or coalesce(btrim(row_data.j ->> 'phone'), '') = ''
  ) then
    raise exception 'Every imported row must include a phone number' using errcode = '22023';
  end if;

  insert into public.import_batches
    (zone_id, actor_id, source, file_name, status, total_rows, valid_rows, error_rows, imported_rows, completed_at)
  values
    (v_zone, auth.uid(), 'csv_upload', left(btrim(coalesce(p_file_name, '')), 200), 'completed',
     greatest(p_rows_in_file, v_count), v_count, greatest(p_rows_rejected, 0), v_count, now())
  returning id into v_batch;

  insert into public.registrations
    (first_name, surname, kingschat_username, designation, title, age_group, phone,
     zone_id, registration_status, payment_status, registration_source)
  select r.j ->> 'first_name', r.j ->> 'surname', r.j ->> 'kingschat_username',
         r.j ->> 'designation', r.j ->> 'title', r.j ->> 'age_range', r.j ->> 'phone',
         v_zone, 'registered', 'unpaid'::public.payment_status, 'zone_bulk_upload'
  from jsonb_array_elements(p_rows) as r(j);

  insert into public.import_rows
    (batch_id, row_number, first_name, surname, kingschat_username, designation, title,
     age_group, phone, zone_id, payment_status, registration_source, status)
  select v_batch, r.ordinality, r.j ->> 'first_name', r.j ->> 'surname', r.j ->> 'kingschat_username',
         r.j ->> 'designation', r.j ->> 'title', r.j ->> 'age_range', r.j ->> 'phone', v_zone,
         'unpaid', 'zone_bulk_upload', 'imported'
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
