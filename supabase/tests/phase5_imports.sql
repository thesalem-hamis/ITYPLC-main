-- Phase 5 tests: bulk import function, batches, audit trail, zone isolation.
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
  execute q;
  get diagnostics got = row_count;
  if got <> want then raise exception 'FAIL: % (expected % rows, got %)', label, want, got; end if;
  raise notice 'PASS: %', label;
end $$;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'hq@example.com'),
  ('00000000-0000-0000-0000-0000000000b1', 'a@example.com'),
  ('00000000-0000-0000-0000-0000000000b2', 'b@example.com');

-- Two seeded zones (uuid primary keys).
select (select id from public.zones where slug = 'aba-zone' limit 1) as za \gset
select (select id from public.zones where slug = 'abakaliki-zone' limit 1) as zb \gset

insert into public.user_profiles (id, role, zone_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'hq_admin', null),
  ('00000000-0000-0000-0000-0000000000b1', 'zone_admin', :za),
  ('00000000-0000-0000-0000-0000000000b2', 'zone_admin', :zb);

-- Who may call the import ------------------------------------------------------
set local role anon;
select pg_temp.expect_fail($$select * from public.import_registrations('f.csv','[{"first_name":"A"}]'::jsonb,1,0,0)$$, 'anon cannot import');
reset role;

set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1');
select pg_temp.expect_fail($$select * from public.import_registrations('f.csv','[{"first_name":"A","surname":"B","kingschat_username":"ab","designation":"Bro","title":"Bro","age_range":"13–18","payment_status":"paid"}]'::jsonb,1,0,0)$$, 'HQ admin (no zone) cannot use the zone import');
reset role;

-- A successful import by zone A admin ------------------------------------------
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b1');
select * from public.import_registrations('zone-a.csv', $j$[
  {"first_name":" Ada ","surname":"Obi","kingschat_username":"@adaobi","designation":"Sis","title":"Sis","age_range":"19–25","payment_status":"paid","zone_id":"$$ || :zb || $$"},
  {"first_name":"Ben","surname":"Eze","kingschat_username":"benez","designation":"Pastor","title":"Bro","age_range":"26–35","payment_status":"unpaid"}
]$j$::jsonb, 5, 2, 1);
reset role;

select pg_temp.expect_count($$select 1 from public.registrations where registration_source = 'zone_bulk_upload' and zone_id = $$ || :za, 2, 'both rows saved as zone_bulk_upload in the admin''s zone');
select pg_temp.expect_count($$select 1 from public.registrations where zone_id = $$ || :zb, 0, 'a zone_id inside the file is ignored (nothing lands in another zone)');
select pg_temp.expect_count($$select 1 from public.registrations where kingschat_username = 'adaobi' and first_name = 'Ada' and payment_status = 'unpaid'$$, 1, 'names trimmed, @ stripped, and imports remain unconfirmed');
select pg_temp.expect_count($$select 1 from public.import_rows where first_name = 'Ada' and payment_status = 'paid'$$, 1, 'zone-reported payment is retained in the import audit');
select pg_temp.expect_count($$select 1 from public.import_batches where zone_id = $$ || :za || $$ and actor_id = '00000000-0000-0000-0000-0000000000b1' and file_name = 'zone-a.csv' and total_rows = 5 and valid_rows = 2 and error_rows = 2 and imported_rows = 2$$, 1, 'batch records zone, actor, file and counts');
select pg_temp.expect_count($$select 1 from public.import_rows where batch_id in (select id from public.import_batches where zone_id = $$ || :za) and status = 'imported'$$, 2, 'every imported row is recorded against its batch');
select pg_temp.expect_count($$select 1 from public.audit_logs where action = 'import.completed' and entity_type = 'import_batch' and actor_id = '00000000-0000-0000-0000-0000000000b1'$$, 1, 'import itself is audited');

-- Atomicity ---------------------------------------------------------------------------
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b1');
select pg_temp.expect_fail($$select * from public.import_registrations('bad.csv', '[
  {"first_name":"Good","surname":"Row","kingschat_username":"good","designation":"Bro","title":"Bro","age_range":"13–18","payment_status":"unpaid"},
  {"surname":"NoFirstName","kingschat_username":"bad","designation":"Bro","title":"Bro","age_range":"13–18","payment_status":"unpaid"}
]'::jsonb, 2, 0, 0)$$, 'one invalid row aborts the whole import');
select pg_temp.expect_fail($$select * from public.import_registrations('x.csv', '[{"first_name":"A","surname":"B","kingschat_username":"ab","designation":"Bro","title":"Bro","age_range":"13–18","payment_status":"maybe"}]'::jsonb, 1, 0, 0)$$, 'invalid payment status aborts');
select pg_temp.expect_fail($$select * from public.import_registrations('x.csv', '[]'::jsonb, 0, 0, 0)$$, 'empty import rejected');
reset role;
select pg_temp.expect_count($$select 1 from public.registrations where first_name = 'Good'$$, 0, 'nothing from the failed import was saved');
select pg_temp.expect_count($$select 1 from public.import_batches$$, 1, 'no batch left behind by failed imports');

-- Zone isolation ------------------------------------------------------------------------
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b2');
select pg_temp.expect_count('select 1 from public.import_batches', 0, 'other zone cannot see this zone''s batches');
select pg_temp.expect_count('select 1 from public.registrations', 0, 'other zone cannot see the imported participants');
select pg_temp.expect_fail($$insert into public.import_batches (zone_id, actor_id, source, file_name) values ($$ || :za || $$, '00000000-0000-0000-0000-0000000000b2', 'csv_upload', 'spoof.csv')$$, 'a zone admin cannot write a batch for another zone');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1');
select pg_temp.expect_count('select 1 from public.import_batches', 1, 'HQ sees all batches');
reset role;

-- Zone admins can manage their own registrations, not another zone's --------------
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b1');
select pg_temp.expect_fail($$update public.registrations set payment_status = 'paid' where first_name = 'Ben'$$, 'zone admin cannot confirm payment directly');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b2');
select pg_temp.expect_fail($$update public.registrations set payment_status = 'refunded' where first_name = 'Ada'$$, 'another zone cannot change this zone''s registrations');
reset role;

-- Audit history cannot be rewritten by clients ------------------------------------------
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1');
select pg_temp.expect_updated($$update public.audit_logs set action = 'x'$$, 0, 'audit history cannot be rewritten');
reset role;

rollback;