-- ============================================================
-- COMPREHENSIVE PAYMENT SYNC DIAGNOSTIC + FIX
-- Run this entire block in Supabase SQL Editor
-- ============================================================

-- STEP 1: Show all payment submissions
select 'SUBMISSIONS' as section, id, status, zone_id, amount_received, expected_amount, confirmed_at, created_at
from public.payment_submissions
order by created_at desc;

-- STEP 2: Show all submission participants
select 'PARTICIPANTS' as section, id, submission_id, registration_id, is_active, fee_amount
from public.payment_submission_participants
order by submission_id, registration_id;

-- STEP 3: Show all registrations with payment status
select 'REGISTRATIONS' as section, id, first_name, surname, payment_status, payment_confirmed_at, payment_submission_id, zone_id
from public.registrations
where registration_status = 'registered'
order by created_at desc
limit 100;

-- ============================================================
-- STEP 4: FIX - Update registrations linked to confirmed submissions
-- ============================================================

-- If payment_submission_participants has rows linking confirmed submissions to registrations:
update public.registrations r
set payment_status = 'paid',
    payment_submission_id = null,
    payment_confirmed_at = coalesce(ps.confirmed_at, ps.created_at)
from public.payment_submission_participants sp
join public.payment_submissions ps on ps.id = sp.submission_id
where r.id = sp.registration_id
  and ps.status = 'confirmed'
  and (r.payment_status <> 'paid' or r.payment_confirmed_at is null);

-- Clear stale submission links on confirmed submissions
update public.registrations r
set payment_submission_id = null
from public.payment_submission_participants sp
join public.payment_submissions ps on ps.id = sp.submission_id
where r.id = sp.registration_id
  and ps.status = 'confirmed'
  and r.payment_submission_id is not null;

-- ============================================================
-- STEP 5: VERIFICATION
-- ============================================================

-- Total paid registrations
select 'PAID_COUNT' as section, count(*) as total_paid from public.registrations where payment_status = 'paid';

-- Confirmed submissions with paid vs unpaid participants
select 
  'SUBMISSION_SYNC' as section,
  ps.id as submission_id,
  ps.status as submission_status,
  count(sp.registration_id) as total_participants,
  count(case when r.payment_status = 'paid' then 1 end) as paid_participants
from public.payment_submissions ps
left join public.payment_submission_participants sp on sp.submission_id = ps.id
left join public.registrations r on r.id = sp.registration_id
where ps.status = 'confirmed'
group by ps.id, ps.status
order by ps.created_at desc;
