-- Bulk zone import for ITPLC 2027.
--
-- * public.import_registrations(): the ONLY way to bulk-create registrations. It derives the
--   zone from the signed-in account (never from the client), validates every row through the
--   table constraints, and records the batch for audit.
-- * import_batches / import_rows: written only by import_registrations(); clients get read access
--   scoped by Row Level Security.

begin;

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
  v_zone := public.current_app_zone_id();  -- the zone always comes from the caller's profile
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

  -- Table constraints validate every row; any bad row aborts the whole batch.
  insert into public.registrations
    (first_name, surname, kingschat_username, designation, title, age_group,
     zone_id, registration_status, payment_status, registration_source)
  select r.j ->> 'first_name', r.j ->> 'surname', r.j ->> 'kingschat_username',
         r.j ->> 'designation', r.j ->> 'title', r.j ->> 'age_range',
         v_zone, 'registered', (r.j ->> 'payment_status')::public.payment_status, 'zone_bulk_upload'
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