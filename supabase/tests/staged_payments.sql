-- Staged payment security and lifecycle tests.
--   psql "$DB_URL" -v ON_ERROR_STOP=1 -f supabase/tests/staged_payments.sql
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
  ('00000000-0000-0000-0000-0000000000c1', 'hq-payments@example.com'),
  ('00000000-0000-0000-0000-0000000000c2', 'zone-payments@example.com'),
  ('00000000-0000-0000-0000-0000000000c3', 'other-zone@example.com');

select (select id from public.zones where slug = 'aba-zone' limit 1) as za \gset
select (select id from public.zones where slug = 'abakaliki-zone' limit 1) as zb \gset

insert into public.user_profiles (id, role, zone_id) values
  ('00000000-0000-0000-0000-0000000000c1', 'hq_admin', null),
  ('00000000-0000-0000-0000-0000000000c2', 'zone_admin', :'za'),
  ('00000000-0000-0000-0000-0000000000c3', 'zone_admin', :'zb');

insert into public.registrations (
  id, first_name, surname, kingschat_username, designation, title, age_group,
  zone_id, registration_status, payment_status, registration_source, email
) values
  ('10000000-0000-0000-0000-000000000001', 'Ada', 'Pastor', 'ada-payments', 'Zonal Manager', 'Pastor', '19–25',
   :'za', 'registered', 'unpaid', 'zone_ui', 'ada-payments@example.com'),
  ('10000000-0000-0000-0000-000000000002', 'Ben', 'Delegate', 'ben-payments', 'Nominated Delegate', 'Brother', '19–25',
   :'za', 'registered', 'unpaid', 'zone_ui', 'ben-payments@example.com'),
  ('10000000-0000-0000-0000-000000000003', 'Cora', 'Otherzone', 'cora-payments', 'Nominated Delegate', 'Sister', '19–25',
   :'zb', 'registered', 'unpaid', 'zone_ui', 'cora-payments@example.com');

set local role authenticated;
select pg_temp.act_as('00000000-0000-0000-0000-0000000000c1');
select pg_temp.expect_fail(
  'insert into public.registrations (first_name, surname, designation, title, age_group, zone_id, registration_source, payment_status) values '
    || '(''Direct'', ''Paid'', ''Nominated Delegate'', ''Brother'', ''19–25'', '
    || quote_literal(:'za') || ', ''zone_ui'', ''paid'')',
  'even HQ cannot create a registration as paid before verification'
);
reset role;

set local role service_role;
select pg_temp.expect_fail(
  'select * from public.submit_zone_payment_batch('
    || quote_literal('00000000-0000-0000-0000-0000000000c2')
    || ', array[''10000000-0000-0000-0000-000000000003''::uuid], 5, null, '
    || quote_literal(:'za' || '/proof.pdf')
    || ', null)',
  'zone manager cannot submit participants from another zone'
);
select pg_temp.expect_fail(
  'select * from public.submit_zone_payment_batch('
    || quote_literal('00000000-0000-0000-0000-0000000000c2')
    || ', array[''10000000-0000-0000-0000-000000000001''::uuid], 20.001, null, '
    || quote_literal(:'za' || '/proof.pdf')
    || ', null)',
  'payment amounts with fractions smaller than one cent are rejected'
);

select *
from public.submit_zone_payment_batch(
  '00000000-0000-0000-0000-0000000000c2',
  array['10000000-0000-0000-0000-000000000001'::uuid, '10000000-0000-0000-0000-000000000002'::uuid],
  1, 'ref-1', :'za' || '/proof.pdf', null
) \gset
reset role;

select pg_temp.expect_count(
  $$select 1 from public.registrations where id in ('10000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002') and payment_status = 'unpaid' and payment_confirmed_at is null$$,
  2,
  'submission alone does not confirm participants'
);
select pg_temp.expect_count(
  $$select 1 from public.registration_tickets where registration_id in ('10000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002')$$,
  0,
  'submission alone does not issue tickets'
);

set local role service_role;
select pg_temp.expect_fail(
  'select * from public.confirm_payment_submission('
    || quote_literal('00000000-0000-0000-0000-0000000000c2') || ', '
    || quote_literal(:'submission_id') || ', true)',
  'zone manager cannot confirm payment'
);
select pg_temp.expect_fail(
  'select * from public.confirm_payment_submission('
    || quote_literal('00000000-0000-0000-0000-0000000000c1') || ', '
    || quote_literal(:'submission_id') || ', false)',
  'payment cannot be confirmed without an evidence verification attestation'
);
select pg_temp.expect_fail(
  'select * from public.confirm_payment_submission('
    || quote_literal('00000000-0000-0000-0000-0000000000c1') || ', '
    || quote_literal(:'submission_id') || ', true)',
  'mismatched payment amount cannot be confirmed'
);
select public.request_payment_correction('00000000-0000-0000-0000-0000000000c1', :'submission_id', 'Please submit the correct amount and evidence.');
select pg_temp.expect_fail(
  'select * from public.confirm_payment_submission('
    || quote_literal('00000000-0000-0000-0000-0000000000c1') || ', '
    || quote_literal(:'submission_id') || ', true)',
  'a submission awaiting zone correction cannot be confirmed'
);
select *
from public.submit_zone_payment_batch(
  '00000000-0000-0000-0000-0000000000c2',
  array['10000000-0000-0000-0000-000000000001'::uuid, '10000000-0000-0000-0000-000000000002'::uuid],
  30, 'ref-2', :'za' || '/corrected-proof.pdf', :'submission_id'
);
select *
from public.confirm_payment_submission('00000000-0000-0000-0000-0000000000c1', :'submission_id', true);
reset role;

select pg_temp.expect_count(
  $$select 1 from public.registrations where id in ('10000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002') and payment_status = 'paid' and payment_confirmed_at is not null$$,
  2,
  'only Super Admin confirmation marks the selected participants paid'
);
select pg_temp.expect_count(
  $$select 1 from public.registration_tickets where registration_id in ('10000000-0000-0000-0000-000000000001','10000000-0000-0000-0000-000000000002')$$,
  2,
  'Super Admin confirmation creates one ticket per participant'
);
select pg_temp.expect_count(
  $$select 1 from public.registration_tickets where ticket_token is not null group by ticket_token having count(*) > 1$$,
  0,
  'ticket tokens are unique'
);

rollback;
