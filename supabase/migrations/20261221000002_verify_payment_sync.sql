-- Diagnostic: Check payment submission -> registration sync status
-- Run this in Supabase SQL Editor to verify the fix worked.

-- 1. Confirm submissions and their participant counts
select 
  ps.id as submission_id,
  ps.status,
  ps.amount_received,
  ps.expected_amount,
  ps.confirmed_at,
  count(sp.registration_id) as participant_count
from public.payment_submissions ps
left join public.payment_submission_participants sp on sp.submission_id = ps.id and sp.is_active
group by ps.id, ps.status, ps.amount_received, ps.expected_amount, ps.confirmed_at
order by ps.created_at desc;

-- 2. Registrations linked to confirmed submissions but NOT marked paid (should be empty after fix)
select 
  r.id as registration_id,
  r.first_name,
  r.surname,
  r.payment_status,
  r.payment_confirmed_at,
  r.payment_submission_id,
  ps.id as submission_id,
  ps.status as submission_status
from public.registrations r
join public.payment_submission_participants sp on sp.registration_id = r.id
join public.payment_submissions ps on ps.id = sp.submission_id
where ps.status = 'confirmed'
  and (r.payment_status <> 'paid' or r.payment_confirmed_at is null);

-- 3. Registrations marked paid with confirmed_at (should show all confirmed delegates)
select 
  r.id as registration_id,
  r.first_name,
  r.surname,
  r.payment_status,
  r.payment_confirmed_at,
  ps.id as submission_id
from public.registrations r
join public.payment_submission_participants sp on sp.registration_id = r.id
join public.payment_submissions ps on ps.id = sp.submission_id
where ps.status = 'confirmed'
  and r.payment_status = 'paid'
order by r.payment_confirmed_at desc;

-- 4. Check if registrations is in supabase_realtime publication
select tablename 
from pg_publication_tables 
where pubname = 'supabase_realtime' 
  and schemaname = 'public'
order by tablename;
