begin;

-- ---------------------------------------------------------------------------
-- Bulk upload RPC v3: adds Email column (needed for KingsPass).
-- Duplicate KingsChat handles (within the file or already registered) are
-- skipped gracefully instead of aborting the whole upload. Skipped rows are
-- recorded in import_rows as 'skipped'. Uses plain 'unpaid' text.
-- ---------------------------------------------------------------------------

alter table public.import_rows
  add column if not exists email text;

-- Allow 'skipped' status for duplicate rows that are intentionally not imported
alter table public.import_rows
  drop constraint if exists import_rows_status_check;

alter table public.import_rows
  add constraint import_rows_status_check
  check (status in ('valid', 'error', 'imported', 'skipped'));

-- ---------------------------------------------------------------------------
-- 6-arg overload (HQ admin passes zone_id explicitly)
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

  -- Phone + email are required for every row
  if exists (
    select 1
    from jsonb_array_elements(p_rows) as row_data(j)
    where jsonb_typeof(row_data.j) is distinct from 'object'
       or coalesce(btrim(row_data.j ->> 'phone'), '') = ''
       or coalesce(btrim(row_data.j ->> 'email'), '') = ''
  ) then
    raise exception 'Every imported row must include a phone number and email address' using errcode = '22023';
  end if;

  insert into public.import_batches
    (zone_id, actor_id, source, file_name, status, total_rows, valid_rows, error_rows, imported_rows, completed_at)
  values
    (v_zone, auth.uid(), 'csv_upload', left(btrim(coalesce(p_file_name, '')), 200), 'completed',
     greatest(p_rows_in_file, jsonb_array_length(p_rows)), jsonb_array_length(p_rows),
     greatest(p_rows_rejected, 0), 0, now())
  returning id into v_batch;

  -- Clean up stale reservations: handles/emails in the reservations table
  -- but NOT in registrations (e.g., from deleted registrations).
  -- Without this, re-importing a previously deleted delegate would be blocked.
  delete from private.registration_identity_reservations
  where identity_type = 'kingschat'
    and normalized_value not in (
      select lower(kingschat_username)
      from public.registrations
      where kingschat_username is not null
    );

  delete from private.registration_identity_reservations
  where identity_type = 'email'
    and normalized_value not in (
      select lower(trim(email))
      from public.registrations
      where email is not null and length(trim(email)) > 0
    );

  -- Reserved handles/emails: already-registered OR in the identity reservations table
  -- (the BEFORE INSERT trigger checks reservations, so both must be excluded).
  create temp table _reserved_handles (h text) on commit drop;
  create temp table _reserved_emails (e text) on commit drop;

  insert into _reserved_handles
  select lower(kingschat_username) as h
  from public.registrations
  where kingschat_username is not null
  union
  select normalized_value
  from private.registration_identity_reservations
  where identity_type = 'kingschat';

  insert into _reserved_emails
  select lower(trim(email)) as e
  from public.registrations
  where email is not null and length(trim(email)) > 0
  union
  select normalized_value
  from private.registration_identity_reservations
  where identity_type = 'email';

  -- Dedup within the batch (keep first occurrence of each handle),
  -- then skip any handle already registered.
  with input_rows as (
    select r.ordinality,
           r.j ->> 'first_name' as first_name,
           r.j ->> 'surname' as surname,
           r.j ->> 'kingschat_username' as kingschat_username,
           r.j ->> 'designation' as designation,
           r.j ->> 'title' as title,
           r.j ->> 'age_range' as age_range,
           r.j ->> 'phone' as phone,
           r.j ->> 'email' as email
    from jsonb_array_elements(p_rows) with ordinality as r(j)
  ),
  deduped as (
    select distinct on (lower(coalesce(kingschat_username, ''))) *
    from input_rows
    order by lower(coalesce(kingschat_username, '')), ordinality
  ),
  new_rows as (
    select * from deduped
    where lower(coalesce(kingschat_username, '')) not in (select h from _reserved_handles)
      and lower(coalesce(email, '')) not in (select e from _reserved_emails)
  ),
  inserted as (
    insert into public.registrations
      (first_name, surname, kingschat_username, designation, title, age_group, phone, email,
       zone_id, registration_status, payment_status, registration_source)
    select first_name, surname, kingschat_username, designation, title, age_range, phone, email,
           v_zone, 'registered', 'unpaid', 'zone_bulk_upload'
    from new_rows
    on conflict do nothing
    returning id
  )
  select count(*)::integer into v_count from inserted;

  update public.import_batches
  set imported_rows = v_count
  where id = v_batch;

  -- Record every uploaded row: 'imported' for new delegates, 'skipped' for duplicates
  insert into public.import_rows
    (batch_id, row_number, first_name, surname, kingschat_username, designation, title,
     age_group, phone, email, zone_id, payment_status, registration_source, status)
  select
    v_batch,
    ir.ordinality,
    ir.first_name,
    ir.surname,
    ir.kingschat_username,
    ir.designation,
    ir.title,
    ir.age_range,
    ir.phone,
    ir.email,
    v_zone,
    'unpaid',
    'zone_bulk_upload',
    case
      when lower(coalesce(ir.kingschat_username, '')) in (select h from _reserved_handles) then 'skipped'
      when lower(coalesce(ir.email, '')) in (select e from _reserved_emails) then 'skipped'
      when ir.ordinality <> (
        select min(ir2.ordinality)
        from (
          select r.ordinality,
                 r.j ->> 'kingschat_username' as kingschat_username
          from jsonb_array_elements(p_rows) with ordinality as r(j)
        ) ir2
        where lower(coalesce(ir2.kingschat_username, '')) = lower(coalesce(ir.kingschat_username, ''))
      ) then 'skipped'
      else 'imported'
    end
  from (
    select r.ordinality,
           r.j ->> 'first_name' as first_name,
           r.j ->> 'surname' as surname,
           r.j ->> 'kingschat_username' as kingschat_username,
           r.j ->> 'designation' as designation,
           r.j ->> 'title' as title,
           r.j ->> 'age_range' as age_range,
           r.j ->> 'phone' as phone,
           r.j ->> 'email' as email
    from jsonb_array_elements(p_rows) with ordinality as r(j)
  ) ir;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), 'import.completed', 'import_batch', v_batch,
          jsonb_build_object('rows_imported', v_count,
                             'rows_skipped_duplicates', jsonb_array_length(p_rows) - v_count,
                             'registration_source', 'zone_bulk_upload', 'zone_id', v_zone));

  return query select v_batch, v_count;
end;
$$;

revoke all on function public.import_registrations(text, jsonb, integer, integer, integer, uuid) from public, anon;
grant execute on function public.import_registrations(text, jsonb, integer, integer, integer, uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 5-arg overload (zone admin uses their own zone)
-- ---------------------------------------------------------------------------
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

  -- Phone + email are required for every row
  if exists (
    select 1
    from jsonb_array_elements(p_rows) as row_data(j)
    where jsonb_typeof(row_data.j) is distinct from 'object'
       or coalesce(btrim(row_data.j ->> 'phone'), '') = ''
       or coalesce(btrim(row_data.j ->> 'email'), '') = ''
  ) then
    raise exception 'Every imported row must include a phone number and email address' using errcode = '22023';
  end if;

  insert into public.import_batches
    (zone_id, actor_id, source, file_name, status, total_rows, valid_rows, error_rows, imported_rows, completed_at)
  values
    (v_zone, auth.uid(), 'csv_upload', left(btrim(coalesce(p_file_name, '')), 200), 'completed',
     greatest(p_rows_in_file, jsonb_array_length(p_rows)), jsonb_array_length(p_rows),
     greatest(p_rows_rejected, 0), 0, now())
  returning id into v_batch;

  -- Clean up stale reservations: handles/emails in the reservations table
  -- but NOT in registrations (e.g., from deleted registrations).
  -- Without this, re-importing a previously deleted delegate would be blocked.
  delete from private.registration_identity_reservations
  where identity_type = 'kingschat'
    and normalized_value not in (
      select lower(kingschat_username)
      from public.registrations
      where kingschat_username is not null
    );

  delete from private.registration_identity_reservations
  where identity_type = 'email'
    and normalized_value not in (
      select lower(trim(email))
      from public.registrations
      where email is not null and length(trim(email)) > 0
    );

  -- Reserved handles/emails: already-registered OR in the identity reservations table
  create temp table _reserved_handles (h text) on commit drop;
  create temp table _reserved_emails (e text) on commit drop;

  insert into _reserved_handles
  select lower(kingschat_username) as h
  from public.registrations
  where kingschat_username is not null
  union
  select normalized_value
  from private.registration_identity_reservations
  where identity_type = 'kingschat';

  insert into _reserved_emails
  select lower(trim(email)) as e
  from public.registrations
  where email is not null and length(trim(email)) > 0
  union
  select normalized_value
  from private.registration_identity_reservations
  where identity_type = 'email';

  -- Dedup within the batch (keep first occurrence of each handle),
  -- then skip any handle already registered.
  with input_rows as (
    select r.ordinality,
           r.j ->> 'first_name' as first_name,
           r.j ->> 'surname' as surname,
           r.j ->> 'kingschat_username' as kingschat_username,
           r.j ->> 'designation' as designation,
           r.j ->> 'title' as title,
           r.j ->> 'age_range' as age_range,
           r.j ->> 'phone' as phone,
           r.j ->> 'email' as email
    from jsonb_array_elements(p_rows) with ordinality as r(j)
  ),
  deduped as (
    select distinct on (lower(coalesce(kingschat_username, ''))) *
    from input_rows
    order by lower(coalesce(kingschat_username, '')), ordinality
  ),
  new_rows as (
    select * from deduped
    where lower(coalesce(kingschat_username, '')) not in (select h from _reserved_handles)
      and lower(coalesce(email, '')) not in (select e from _reserved_emails)
  ),
  inserted as (
    insert into public.registrations
      (first_name, surname, kingschat_username, designation, title, age_group, phone, email,
       zone_id, registration_status, payment_status, registration_source)
    select first_name, surname, kingschat_username, designation, title, age_range, phone, email,
           v_zone, 'registered', 'unpaid', 'zone_bulk_upload'
    from new_rows
    on conflict do nothing
    returning id
  )
  select count(*)::integer into v_count from inserted;

  update public.import_batches
  set imported_rows = v_count
  where id = v_batch;

  -- Record every uploaded row: 'imported' for new delegates, 'skipped' for duplicates
  insert into public.import_rows
    (batch_id, row_number, first_name, surname, kingschat_username, designation, title,
     age_group, phone, email, zone_id, payment_status, registration_source, status)
  select
    v_batch,
    ir.ordinality,
    ir.first_name,
    ir.surname,
    ir.kingschat_username,
    ir.designation,
    ir.title,
    ir.age_range,
    ir.phone,
    ir.email,
    v_zone,
    'unpaid',
    'zone_bulk_upload',
    case
      when lower(coalesce(ir.kingschat_username, '')) in (select h from _reserved_handles) then 'skipped'
      when lower(coalesce(ir.email, '')) in (select e from _reserved_emails) then 'skipped'
      when ir.ordinality <> (
        select min(ir2.ordinality)
        from (
          select r.ordinality,
                 r.j ->> 'kingschat_username' as kingschat_username
          from jsonb_array_elements(p_rows) with ordinality as r(j)
        ) ir2
        where lower(coalesce(ir2.kingschat_username, '')) = lower(coalesce(ir.kingschat_username, ''))
      ) then 'skipped'
      else 'imported'
    end
  from (
    select r.ordinality,
           r.j ->> 'first_name' as first_name,
           r.j ->> 'surname' as surname,
           r.j ->> 'kingschat_username' as kingschat_username,
           r.j ->> 'designation' as designation,
           r.j ->> 'title' as title,
           r.j ->> 'age_range' as age_range,
           r.j ->> 'phone' as phone,
           r.j ->> 'email' as email
    from jsonb_array_elements(p_rows) with ordinality as r(j)
  ) ir;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (auth.uid(), 'import.completed', 'import_batch', v_batch,
          jsonb_build_object('rows_imported', v_count,
                             'rows_skipped_duplicates', jsonb_array_length(p_rows) - v_count,
                             'registration_source', 'zone_bulk_upload'));

  return query select v_batch, v_count;
end;
$$;

revoke all on function public.import_registrations(text, jsonb, integer, integer, integer) from public, anon;
grant execute on function public.import_registrations(text, jsonb, integer, integer, integer) to authenticated;

commit;
