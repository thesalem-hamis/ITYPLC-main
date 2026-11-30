-- Phase 5 tests: bulk import function, batches, attestation audit, payment audit.
--   psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/phase5_imports.sql
begin;

create function pg_temp.act_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', uid, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', uid::text, true);
end $$;
create function pg_temp.expect_count(q text, want bigint, label text) returns void language plpgsql as $$
declare got bigint;
begin
  execute 'select count(*) from (' || q || ') s' into got;
  if got <> want then raise exception 'FAIL: % (expected %, got %)', label, want, got; end if;
  raise notice 'PASS: %', label;
end $$;
create function pg_temp.expect_fail(q text, label text) returns void language plpgsql as $$
declare ok boolean := false;
begin
  begin execute q; ok := true; exception when others then null; end;
  if ok then raise exception 'FAIL (expected an error): %', label; end if;
  raise notice 'PASS: %', label;
end $$;
create function pg_temp.expect_updated(q text, want bigint, label text) returns void language plpgsql as $$
declare got bigint;
begin
  execute q; get diagnostics got = row_count;
  if got <> want then raise exception 'FAIL: % (expected % rows, got %)', label, want, got; end if;
  raise notice 'PASS: %', label;
end $$;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'hq@example.com'),
  ('00000000-0000-0000-0000-0000000000b1', 'a@example.com'),
  ('00000000-0000-0000-0000-0000000000b2', 'b@example.com');
select (select id from public.zones order by id limit 1) as za \gset
select (select id from public.zones order by id offset 1 limit 1) as zb \gset
insert into public.profiles (id, full_name, role, zone_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'HQ', 'hq_admin', null),
  ('00000000-0000-0000-0000-0000000000b1', 'Staff A', 'zone_staff', :za),
  ('00000000-0000-0000-0000-0000000000b2', 'Staff B', 'zone_staff', :zb);

-- Who may call the import ------------------------------------------------------
set local role anon;
select pg_temp.expect_fail($$select * from public.import_registrations('f.csv','[{"first_name":"A"}]'::jsonb,1,0,0)$$, 'anon cannot import');
reset role;
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1');
select pg_temp.expect_fail($$select * from public.import_registrations('f.csv','[{"first_name":"A","surname":"B","kingschat_username":"ab","designation":"Bro","title":"Bro","age_range":"13–18","payment_status":"paid"}]'::jsonb,1,0,0)$$, 'HQ admin (no zone) cannot use the zone import');
reset role;

-- A successful import by zone A staff ----------------------------------------------
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b1');
select * from public.import_registrations('zone-a.csv', $j$[
  {"first_name":" Ada ","surname":"Obi","kingschat_username":"@adaobi","designation":"Sis","title":"Sis","age_range":"19–25","payment_status":"paid","zone_id":2},
  {"first_name":"Ben","surname":"Eze","kingschat_username":"benez","designation":"Pastor","title":"Bro","age_range":"26–35","payment_status":"unpaid"}
]$j$::jsonb, 5, 2, 1);
reset role;

select pg_temp.expect_count($$select 1 from public.registrations where source = 'bulk_upload' and zone_id = $$ || :za, 2, 'both rows saved as bulk_upload in the staff member''s zone');
select pg_temp.expect_count($$select 1 from public.registrations where zone_id = $$ || :zb, 0, 'a zone_id inside the file is ignored (nothing lands in another zone)');
select pg_temp.expect_count($$select 1 from public.registrations where kingschat_username = 'adaobi' and first_name = 'Ada' and payment_status = 'paid' and created_by = '00000000-0000-0000-0000-0000000000b1'$$, 1, 'names trimmed, @ stripped, paid recorded, importer recorded');
select pg_temp.expect_count($$select 1 from public.import_batches where zone_id = $$ || :za || $$ and imported_by = '00000000-0000-0000-0000-0000000000b1' and file_name = 'zone-a.csv' and rows_in_file = 5 and rows_imported = 2 and rows_rejected = 2 and rows_skipped_duplicates = 1$$, 1, 'batch records importer, zone, file and counts');
select pg_temp.expect_count($$select 1 from public.registrations r join public.import_batches b on b.id = r.import_batch_id where r.source = 'bulk_upload'$$, 2, 'every bulk row links to its batch');
select pg_temp.expect_count($$select 1 from public.audit_logs where action = 'registration.created' and metadata ->> 'payment_attestation' = 'zone_attestation' and metadata ->> 'import_batch_id' is not null and actor_id = '00000000-0000-0000-0000-0000000000b1'$$, 1, 'paid bulk row audited as a zone attestation with its batch');
select pg_temp.expect_count($$select 1 from public.audit_logs where action = 'registration.created' and metadata ->> 'payment_attestation' is null and metadata ->> 'import_batch_id' is not null$$, 1, 'unpaid bulk row audited without attestation');
select pg_temp.expect_count($$select 1 from public.audit_logs where action = 'import.completed'$$, 1, 'import itself is audited');

-- Atomicity ---------------------------------------------------------------------------
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b1');
select pg_temp.expect_fail($$select * from public.import_registrations('bad.csv', '[
  {"first_name":"Good","surname":"Row","kingschat_username":"good","designation":"Bro","title":"Bro","age_range":"13–18","payment_status":"unpaid"},
  {"first_name":"Bad","surname":"Row","kingschat_username":"bad","designation":"Bishop","title":"Bro","age_range":"13–18","payment_status":"unpaid"}
]'::jsonb, 2, 0, 0)$$, 'one invalid row aborts the whole import');
select pg_temp.expect_fail($$select * from public.import_registrations('x.csv', '[{"first_name":"A","surname":"B","kingschat_username":"ab","designation":"Bro","title":"Bro","age_range":"13–18","payment_status":"maybe"}]'::jsonb, 1, 0, 0)$$, 'invalid payment status aborts');
select pg_temp.expect_fail($$select * from public.import_registrations('x.csv', '[]'::jsonb, 0, 0, 0)$$, 'empty import rejected');
reset role;
select pg_temp.expect_count($$select 1 from public.registrations where first_name = 'Good'$$, 0, 'nothing from the failed import was saved');
select pg_temp.expect_count($$select 1 from public.import_batches$$, 1, 'no batch left behind by failed imports');

-- Visibility of batches --------------------------------------------------------------------
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b2');
select pg_temp.expect_count('select 1 from public.import_batches', 0, 'other zone cannot see this zone''s batches');
select pg_temp.expect_count('select 1 from public.registrations', 0, 'other zone cannot see the imported participants');
select pg_temp.expect_fail($$insert into public.import_batches (zone_id, rows_in_file, rows_imported) values (1, 0, 0)$$, 'clients cannot write batches directly');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1');
select pg_temp.expect_count('select 1 from public.import_batches', 1, 'HQ sees all batches');
reset role;

-- Payment changes by zone staff are audited ------------------------------------------------
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b1');
select pg_temp.expect_updated($$update public.registrations set payment_status = 'paid' where first_name = 'Ben'$$, 1, 'zone staff can mark their own participant paid');
select pg_temp.expect_updated($$update public.registrations set church_branch = 'x' where first_name = 'Ben'$$, 1, 'other edits do not touch payment audit');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b2');
select pg_temp.expect_updated($$update public.registrations set payment_status = 'paid' where first_name = 'Ada'$$, 0, 'another zone cannot change this zone''s payment status');
reset role;
select pg_temp.expect_count($$select 1 from public.audit_logs where action = 'payment.status_changed' and actor_id = '00000000-0000-0000-0000-0000000000b1' and metadata ->> 'from' = 'unpaid' and metadata ->> 'to' = 'paid'$$, 1, 'payment change audited with actor, time and from/to');
select pg_temp.expect_fail($$update public.audit_logs set action = 'x'$$, 'audit history cannot be rewritten');

rollback;
