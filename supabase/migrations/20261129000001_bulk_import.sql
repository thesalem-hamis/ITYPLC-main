-- ITYPLC 2027 - Phase 5: bulk registration support.
-- * import_batches: one row per CSV import (who, which zone, when, how many rows).
-- * registrations.import_batch_id: links bulk-uploaded rows to their batch.
-- * public.import_registrations(): the ONLY way to bulk-create registrations. It derives the
--   zone from the caller's profile (never from the file or the browser) and writes the batch,
--   the rows and the audit entries in one transaction.
-- * registrations_audit(): now records the import batch and zone payment attestations.

create table public.import_batches (
  id                      uuid primary key default gen_random_uuid(),
  zone_id                 smallint not null references public.zones (id),
  imported_by             uuid references auth.users (id) on delete set null,
  source                  text not null default 'csv_upload' check (source = 'csv_upload'),
  file_name               text,
  rows_in_file            integer not null check (rows_in_file >= 0),
  rows_imported           integer not null check (rows_imported >= 0),
  rows_rejected           integer not null default 0 check (rows_rejected >= 0),
  rows_skipped_duplicates integer not null default 0 check (rows_skipped_duplicates >= 0),
  created_at              timestamptz not null default now()
);
create index import_batches_zone_id_idx on public.import_batches (zone_id, created_at desc);

alter table public.registrations
  add column import_batch_id uuid references public.import_batches (id);
create index registrations_import_batch_idx on public.registrations (import_batch_id);

-- Read-only to clients; rows are written only by import_registrations().
alter table public.import_batches enable row level security;
revoke all on public.import_batches from anon, authenticated;
grant select on public.import_batches to authenticated;

create policy import_batches_select_zone on public.import_batches
  for select to authenticated
  using (public.auth_role() = 'zone_staff' and zone_id = public.auth_zone_id());
create policy import_batches_select_hq on public.import_batches
  for select to authenticated using (public.is_hq());

-- Audit trail now carries the batch and marks bulk "Yes" payments as zone attestations
-- (a zone's statement that payment was received, not independent bank verification).
create or replace function public.registrations_audit()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, zone_id, metadata)
    values (
      auth.uid(), 'registration.created', 'registration', new.id, new.zone_id,
      jsonb_build_object('source', new.source, 'payment_status', new.payment_status, 'import_batch_id', new.import_batch_id)
      || case when new.source = 'bulk_upload' and new.payment_status = 'paid'
              then jsonb_build_object('payment_attestation', 'zone_attestation')
              else '{}'::jsonb end
    );
  elsif new.payment_status is distinct from old.payment_status then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, zone_id, metadata)
    values (auth.uid(), 'payment.status_changed', 'registration', new.id, new.zone_id,
            jsonb_build_object('from', old.payment_status, 'to', new.payment_status, 'source', 'manual'));
  end if;
  return new;
end;
$$;

create function public.import_registrations(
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
  v_zone  smallint;
  v_batch uuid;
  v_count integer;
begin
  if public.auth_role() is distinct from 'zone_staff' then
    raise exception 'Only zone staff can import registrations' using errcode = '42501';
  end if;
  v_zone := public.auth_zone_id();  -- the zone always comes from the caller's profile

  if jsonb_typeof(p_rows) is distinct from 'array' or jsonb_array_length(p_rows) = 0 then
    raise exception 'No rows to import' using errcode = '22023';
  end if;
  if jsonb_array_length(p_rows) > 1000 then
    raise exception 'An import is limited to 1000 rows' using errcode = '22023';
  end if;
  v_count := jsonb_array_length(p_rows);

  insert into public.import_batches (zone_id, imported_by, file_name, rows_in_file, rows_imported, rows_rejected, rows_skipped_duplicates)
  values (v_zone, auth.uid(), left(btrim(coalesce(p_file_name, '')), 200), greatest(p_rows_in_file, v_count),
          v_count, greatest(p_rows_rejected, 0), greatest(p_rows_skipped, 0))
  returning id into v_batch;

  -- Table constraints validate every row; any bad row aborts the whole batch.
  insert into public.registrations
    (first_name, surname, kingschat_username, designation, title, age_range,
     zone_id, source, payment_status, created_by, import_batch_id)
  select r.j ->> 'first_name', r.j ->> 'surname', r.j ->> 'kingschat_username',
         r.j ->> 'designation', r.j ->> 'title', r.j ->> 'age_range',
         v_zone, 'bulk_upload', (r.j ->> 'payment_status')::public.payment_status, auth.uid(), v_batch
  from jsonb_array_elements(p_rows) as r(j);

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, zone_id, metadata)
  values (auth.uid(), 'import.completed', 'import_batch', v_batch, v_zone,
          jsonb_build_object('rows_imported', v_count, 'rows_rejected', greatest(p_rows_rejected, 0),
                             'rows_skipped_duplicates', greatest(p_rows_skipped, 0), 'source', 'csv_upload'));

  return query select v_batch, v_count;
end;
$$;

revoke all on function public.import_registrations(text, jsonb, integer, integer, integer) from public, anon;
grant execute on function public.import_registrations(text, jsonb, integer, integer, integer) to authenticated;
