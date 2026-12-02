-- Phase 6 tests: HQ dashboard statistics and participant-edit auditing.
--   psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/phase6_hq.sql
begin;
create function pg_temp.act_as(uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', jsonb_build_object('sub', uid, 'role', 'authenticated')::text, true);
  perform set_config('request.jwt.claim.sub', uid::text, true);
end $$;
create function pg_temp.expect_count(q text, want bigint, label text) returns void language plpgsql as $$
declare got bigint;
begin execute 'select count(*) from (' || q || ') s' into got;
  if got <> want then raise exception 'FAIL: % (expected %, got %)', label, want, got; end if;
  raise notice 'PASS: %', label; end $$;
create function pg_temp.expect_fail(q text, label text) returns void language plpgsql as $$
declare ok boolean := false;
begin begin execute q; ok := true; exception when others then null; end;
  if ok then raise exception 'FAIL (expected an error): %', label; end if;
  raise notice 'PASS: %', label; end $$;
create function pg_temp.expect_true(cond boolean, label text) returns void language plpgsql as $$
begin if cond is not true then raise exception 'FAIL: %', label; end if; raise notice 'PASS: %', label; end $$;

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'hq@example.com'),
  ('00000000-0000-0000-0000-0000000000b1', 'a@example.com');
select (select id from public.zones order by id limit 1) as za \gset
select (select id from public.zones order by id offset 1 limit 1) as zb \gset
insert into public.profiles (id, full_name, role, zone_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'HQ', 'hq_admin', null),
  ('00000000-0000-0000-0000-0000000000b1', 'Staff A', 'zone_staff', :za);

-- Known data: zone A has 3 (2 paid, 1 unpaid; 2 bulk, 1 online), zone B has 1 unpaid bulk.
insert into public.registrations (first_name, surname, kingschat_username, designation, title, age_range, zone_id, source, payment_status, created_by) values
  ('P1','A','p1','Pastor','Bro','26–35', :za, 'bulk_upload', 'paid',   '00000000-0000-0000-0000-0000000000b1'),
  ('P2','A','p2','Pastor','Bro','26–35', :za, 'bulk_upload', 'paid',   '00000000-0000-0000-0000-0000000000b1'),
  ('P4','B','p4','Bro','Bro','13–18',    :zb, 'bulk_upload', 'unpaid', '00000000-0000-0000-0000-0000000000b1');
insert into public.registrations (first_name, surname, kingschat_username, designation, title, age_range, zone_id, source, payment_status,
  email, phone, country, church_branch, workshop_interests, guardian_email, guardian_phone, consent_acknowledged) values
  ('P3','A','p3','Sis','Sis','19–25', :za, 'online', 'unpaid', 'p3@example.com','123456789','NG','x',array['y'],'g@example.com','123456789', true);

-- Access ----------------------------------------------------------------------------------
set local role anon;
select pg_temp.expect_fail('select public.hq_dashboard_stats()', 'anon cannot call hq_dashboard_stats');
reset role;
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b1');
select pg_temp.expect_fail('select public.hq_dashboard_stats()', 'zone staff cannot call hq_dashboard_stats');
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1');
create temp table stats as select public.hq_dashboard_stats() as s;
reset role;

-- Numbers match the underlying rows -----------------------------------------------------------
select pg_temp.expect_true((select s->>'total' = '4' and s->>'paid' = '2' and s->>'unpaid' = '2' and s->>'online' = '1' and s->>'bulk' = '3' from stats), 'totals: 4 total, 2 paid, 2 unpaid, 1 online, 3 bulk');
select pg_temp.expect_true((select jsonb_array_length(s->'age_ranges') = 3 from stats), 'all three age ranges present');
select pg_temp.expect_true((select (s->'age_ranges'->0->>'label') = '13–18' and (s->'age_ranges'->0->>'count') = '1' and (s->'age_ranges'->1->>'count') = '1' and (s->'age_ranges'->2->>'count') = '2' from stats), 'age range counts 1/1/2 in approved order');
select pg_temp.expect_true((select jsonb_array_length(s->'designations') = 6 from stats), 'all six designations present, even with zero');
select pg_temp.expect_true((select (select (e->>'count')::int from jsonb_array_elements(s->'designations') e where e->>'label' = 'Pastor') = 2
                                   and (select (e->>'count')::int from jsonb_array_elements(s->'designations') e where e->>'label' = 'Tevoo Club Leader') = 0 from stats), 'designation counts incl. a zero');
select pg_temp.expect_true((select jsonb_array_length(s->'zones') = (select count(*) from public.zones) from stats), 'every zone listed (including zones with no registrations)');
select pg_temp.expect_true((select s->'zones'->0->>'id' = :za::text and s->'zones'->0->>'total' = '3' and s->'zones'->0->>'paid' = '2' and s->'zones'->0->>'unpaid' = '1' from stats), 'ranking: busiest zone first with correct paid/unpaid');
select pg_temp.expect_true((select s->'zones'->1->>'id' = :zb::text and s->'zones'->1->>'total' = '1' from stats), 'second zone ranked next');
select pg_temp.expect_true((select (select sum((e->>'total')::int) from jsonb_array_elements(s->'zones') e) = (s->>'total')::int from stats), 'zone totals add up to the overall total');
select pg_temp.expect_true((select (s->>'paid')::int + (s->>'unpaid')::int = (s->>'total')::int and (s->>'online')::int + (s->>'bulk')::int = (s->>'total')::int from stats), 'paid+unpaid and online+bulk both equal the total');

-- Participant-edit auditing ---------------------------------------------------------------------
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1');
update public.registrations set first_name = 'Pat', age_range = '19–25' where kingschat_username = 'p1';
update public.registrations set payment_status = 'unpaid' where kingschat_username = 'p1';
update public.registrations set church_branch = 'Same' where kingschat_username = 'p3';
update public.registrations set church_branch = 'Same' where kingschat_username = 'p3';
reset role;
select pg_temp.expect_count($$select 1 from public.audit_logs where action = 'registration.updated' and metadata -> 'fields' = '["age_range","first_name"]'::jsonb and actor_id = '00000000-0000-0000-0000-0000000000a1'$$, 1, 'HQ edit audited with the changed field names and the HQ actor');
select pg_temp.expect_count($$select 1 from public.audit_logs where action = 'registration.updated' and metadata::text like '%Pat%'$$, 0, 'audit stores field names only, never the values');
select pg_temp.expect_count($$select 1 from public.audit_logs where action = 'payment.status_changed' and actor_id = '00000000-0000-0000-0000-0000000000a1' and metadata ->> 'from' = 'paid' and metadata ->> 'to' = 'unpaid'$$, 1, 'HQ payment change audited (who, from, to)');
select pg_temp.expect_count($$select 1 from public.audit_logs where action = 'payment.status_changed' and metadata ->> 'to' = 'unpaid' and metadata ->> 'from' = 'paid'$$, 1, 'payment change logged once, separate from the field edit');
select pg_temp.expect_count($$select 1 from public.audit_logs a join public.registrations r on r.id = a.entity_id::uuid where a.action = 'registration.updated' and r.kingschat_username = 'p3'$$, 1, 'a no-op re-save of the same value adds no audit noise');

-- Zone staff edits are audited too, and still cannot cross zones -----------------------------------
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b1');
update public.registrations set surname = 'Changed' where kingschat_username = 'p2';
update public.registrations set surname = 'Nope' where kingschat_username = 'p4';
reset role;
select pg_temp.expect_count($$select 1 from public.audit_logs where action = 'registration.updated' and actor_id = '00000000-0000-0000-0000-0000000000b1' and metadata -> 'fields' = '["surname"]'::jsonb$$, 1, 'zone staff edit audited');
select pg_temp.expect_count($$select 1 from public.registrations where kingschat_username = 'p4' and surname = 'B'$$, 1, 'zone staff cannot edit another zone''s participant');
rollback;
