-- Zone activation & individual staff tests.
--   psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/zone_activation.sql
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

insert into auth.users (id, email) values
  ('00000000-0000-0000-0000-0000000000a1', 'hq@example.com'),
  ('00000000-0000-0000-0000-0000000000b1', 'boss@a.com'),
  ('00000000-0000-0000-0000-0000000000b2', 'mary@a.com'),
  ('00000000-0000-0000-0000-0000000000b3', 'david@a.com');

insert into public.user_profiles (id, role, zone_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'hq_admin', null);

select (select id from public.zones where slug = 'aba-zone' limit 1) as za \gset

-- First-time activation: Zone ID + email + password (no code).
select pg_temp.expect_count($$select success from public.claim_zone($$ || :za || $$, '00000000-0000-0000-0000-0000000000b1'::uuid, 'boss@a.com', 'Boss') where success$$, 1, 'first claim activates the zone');
select pg_temp.expect_count($$select 1 from public.zones where id = $$ || :za || $$ and is_activated = true$$, 1, 'zone is marked activated');
select pg_temp.expect_count($$select 1 from public.user_profiles where id = '00000000-0000-0000-0000-0000000000b1' and role = 'zone_admin' and zone_id = $$ || :za || $$ and is_active$$, 1, 'first staff profile is active in the zone');

-- A zone cannot be activated twice.
select pg_temp.expect_count($$select success from public.claim_zone($$ || :za || $$, '00000000-0000-0000-0000-0000000000b3'::uuid, 'david@a.com', 'David')$$, 0, 'a second claim cannot activate the same zone');

-- HQ invites an individual staff member; each person gets their own code.
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1');
select public.invite_zone_staff($$ || :za || $$, 'mary@a.com', 'Mary', now() + interval '1 day', '00000000-0000-0000-0000-0000000000a1') as invite \gset
reset role;

select pg_temp.expect_count($$select success from public.claim_staff_invitation(:invite, '00000000-0000-0000-0000-0000000000b2'::uuid, 'Mary') where success$$, 1, 'invited staff can claim their own account');
select pg_temp.expect_count($$select 1 from public.user_profiles where zone_id = $$ || :za || $$ and role = 'zone_admin'$$, 2, 'two individual staff belong to one zone');

-- Deactivating one staff member leaves the others untouched.
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1');
select public.set_staff_active('00000000-0000-0000-0000-0000000000b2'::uuid, false, '00000000-0000-0000-0000-0000000000a1');
reset role;
select pg_temp.expect_count($$select 1 from public.user_profiles where id = '00000000-0000-0000-0000-0000000000b2' and is_active = false$$, 1, 'one staff member is deactivated');
select pg_temp.expect_count($$select 1 from public.user_profiles where id = '00000000-0000-0000-0000-0000000000b1' and is_active = true$$, 1, 'the other staff member is unaffected');

-- The last active staff member cannot be deactivated.
select pg_temp.expect_fail($$select public.set_staff_active('00000000-0000-0000-0000-0000000000b1'::uuid, false, '00000000-0000-0000-0000-0000000000a1')$$, 'cannot deactivate the last active staff member');

-- A deactivated staff member loses zone privileges (is_zone_admin = false).
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000b2');
select pg_temp.expect_count($$select public.is_zone_admin()$$, 0, 'deactivated staff is not a zone admin');
reset role;

-- HQ can view every zone and its staff.
set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000a1');
select pg_temp.expect_count($$select 1 from public.zones$$, 106, 'HQ can see all seeded zones');
select pg_temp.expect_count($$select 1 from public.get_zone_staff($$ || :za || $$)$$, 2, 'HQ can list the zone staff');
reset role;

rollback;