-- Phase 4 access-control tests. Run against a database with all migrations applied, e.g.
--   psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/phase4_auth.sql
-- Everything runs in one transaction and is rolled back. Any failed assertion aborts with FAIL.
begin;

create function pg_temp.act_as(uid uuid, extra jsonb default '{}'::jsonb) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims', (jsonb_build_object('sub', uid, 'role', 'authenticated') || extra)::text, true);
  perform set_config('request.jwt.claim.sub', uid::text, true);
end $$;

create function pg_temp.expect_count(q text, want bigint, label text) returns void language plpgsql as $$
declare got bigint;
begin
  execute 'select count(*) from (' || q || ') s' into got;
  if got <> want then raise exception 'FAIL: % (expected %, got %)', label, want, got; end if;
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

create function pg_temp.expect_fail(q text, label text) returns void language plpgsql as $$
declare ok boolean := false;
begin
  begin execute q; ok := true; exception when others then null; end;
  if ok then raise exception 'FAIL (expected an error): %', label; end if;
  raise notice 'PASS: %', label;
end $$;

-- Fixtures (as table owner) --------------------------------------------------
insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'hq@example.com'),
  ('00000000-0000-0000-0000-0000000000b1', 'staff-a@example.com'),
  ('00000000-0000-0000-0000-0000000000b2', 'staff-b@example.com'),
  ('00000000-0000-0000-0000-0000000000c1', 'no-profile@example.com');

select zone_id from (select (select id from public.zones order by id limit 1) as zone_id) z \gset
select (select id from public.zones order by id offset 1 limit 1) as zone_b \gset

insert into public.profiles (id, full_name, role, zone_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'HQ One', 'hq_admin', null),
  ('00000000-0000-0000-0000-0000000000b1', 'Staff A', 'zone_staff', :zone_id),
  ('00000000-0000-0000-0000-0000000000b2', 'Staff B', 'zone_staff', :zone_b);

insert into public.registrations (first_name, surname, kingschat_username, designation, title, age_range, zone_id, source, created_by)
values
  ('Ann', 'A', 'ann', 'Bro', 'Bro', '13–18', :zone_id, 'bulk_upload', '00000000-0000-0000-0000-0000000000b1'),
  ('Ben', 'B', 'ben', 'Bro', 'Bro', '13–18', :zone_b, 'bulk_upload', '00000000-0000-0000-0000-0000000000b2');

-- 1. Provisioning function is service-role only ------------------------------
set local role anon;
select pg_temp.expect_fail($$select public.provision_staff_profile('00000000-0000-0000-0000-0000000000d1','X','hq_admin',null,null)$$, 'anon cannot execute provision_staff_profile');
reset role;
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1');
select pg_temp.expect_fail($$select public.provision_staff_profile('00000000-0000-0000-0000-0000000000d1','X','hq_admin',null,null)$$, 'even an HQ admin cannot call provision_staff_profile from the browser');
reset role;

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000d1', 'new@example.com');
set local role service_role;
select public.provision_staff_profile('00000000-0000-0000-0000-0000000000d1', '  New Person ', 'zone_staff', :zone_id::smallint, '00000000-0000-0000-0000-0000000000a1');
reset role;
select pg_temp.expect_count($$select 1 from public.profiles where id = '00000000-0000-0000-0000-0000000000d1' and full_name = 'New Person' and zone_id = $$ || :zone_id, 1, 'service role provisions a trimmed profile linked to its zone');
select pg_temp.expect_count($$select 1 from public.audit_logs where action = 'staff.provisioned' and entity_id = '00000000-0000-0000-0000-0000000000d1' and actor_id = '00000000-0000-0000-0000-0000000000a1'$$, 1, 'provisioning writes an audit entry naming the acting HQ admin');

insert into auth.users (id, email) values ('00000000-0000-0000-0000-0000000000d2', 'x@example.com');
select pg_temp.expect_fail($$select public.provision_staff_profile('00000000-0000-0000-0000-0000000000d2','Y','zone_staff',null,null)$$, 'zone_staff without a zone is rejected');
select pg_temp.expect_fail($$select public.provision_staff_profile('00000000-0000-0000-0000-0000000000d2','Y','hq_admin',1::smallint,null)$$, 'hq_admin with a zone is rejected');
select pg_temp.expect_fail($$select public.provision_staff_profile('00000000-0000-0000-0000-0000000000d2','   ','hq_admin',null,null)$$, 'blank name is rejected');
select pg_temp.expect_fail($$select public.provision_staff_profile('00000000-0000-0000-0000-0000000000d1','Dup','hq_admin',null,null)$$, 'a user cannot be provisioned twice');

-- 2. Clients cannot create or change profiles --------------------------------
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b1');
select pg_temp.expect_fail($$insert into public.profiles (id, full_name, role) values ('00000000-0000-0000-0000-0000000000c1','Me','hq_admin')$$, 'staff cannot insert a profile');
select pg_temp.expect_fail($$update public.profiles set role = 'hq_admin' where id = '00000000-0000-0000-0000-0000000000b1'$$, 'staff cannot promote themselves');
select pg_temp.expect_fail($$update public.profiles set zone_id = 2 where id = '00000000-0000-0000-0000-0000000000b1'$$, 'staff cannot move themselves to another zone');
reset role;

-- 3. Zone isolation, including forged JWT metadata ---------------------------
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b1', '{"user_metadata":{"role":"hq_admin","zone_id":2},"app_metadata":{"role":"hq_admin"}}');
select pg_temp.expect_count('select 1 from public.registrations', 1, 'zone staff sees exactly their zone (forged JWT metadata ignored)');
select pg_temp.expect_count($$select 1 from public.registrations where first_name = 'Ben'$$, 0, 'zone staff cannot read another zone by filtering for it');
select pg_temp.expect_count('select 1 from public.profiles', 1, 'zone staff sees only their own profile');
select pg_temp.expect_count($$select 1 from public.audit_logs where zone_id = $$ || :zone_b, 0, 'zone staff cannot read another zone''s audit log');
select pg_temp.expect_fail($$insert into public.registrations (first_name, surname, kingschat_username, designation, title, age_range, zone_id, source, created_by) values ('X','Y','xy','Bro','Bro','13–18', $$ || :zone_b || $$, 'bulk_upload', '00000000-0000-0000-0000-0000000000b1')$$, 'zone staff cannot insert into another zone');
select pg_temp.expect_fail($$update public.registrations set zone_id = $$ || :zone_b || $$ where first_name = 'Ann'$$, 'zone staff cannot move a registration to another zone');
select pg_temp.expect_updated($$update public.registrations set church_branch = 'x' where first_name = 'Ben'$$, 0, 'zone staff cannot update another zone''s registration');
select pg_temp.expect_updated($$update public.registrations set church_branch = 'x' where first_name = 'Ann'$$, 1, 'zone staff can still update their own zone''s registration');
reset role;

-- 4. A signed-in user with no profile has no access ---------------------------
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c1', '{"user_metadata":{"role":"hq_admin"}}');
select pg_temp.expect_count('select 1 from public.registrations', 0, 'user without a profile sees no registrations');
select pg_temp.expect_count('select 1 from public.profiles', 0, 'user without a profile sees no profiles');
select pg_temp.expect_count('select 1 from public.audit_logs', 0, 'user without a profile sees no audit log');
reset role;

-- 5. HQ has global read access ---------------------------------------------
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1');
select pg_temp.expect_count('select 1 from public.registrations', 2, 'HQ sees registrations from every zone');
select pg_temp.expect_count('select 1 from public.profiles', 4, 'HQ sees every staff profile');
select pg_temp.expect_count($$select 1 from public.audit_logs where action = 'staff.provisioned'$$, 1, 'HQ can read the audit log');
reset role;

-- 6. Public visitors see nothing private -------------------------------------
set local role anon;
select pg_temp.expect_fail('select 1 from public.registrations', 'anon cannot read registrations');
select pg_temp.expect_fail('select 1 from public.profiles', 'anon cannot read profiles');
select pg_temp.expect_fail('select 1 from public.audit_logs', 'anon cannot read the audit log');
reset role;

rollback;
