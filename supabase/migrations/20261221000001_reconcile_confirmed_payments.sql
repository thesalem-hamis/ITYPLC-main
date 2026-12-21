begin;

-- ---------------------------------------------------------------------------
-- Reconcile existing confirmed payment submissions with registration records.
--
-- Some payment submissions already show status = 'confirmed' (Approved) in
-- Submission History, but their linked registrations were never updated to
-- payment_status = 'paid' because confirm_payment_submission was missing or
-- failing at the time. This script back-fills the registration records so
-- delegates show as Paid on the Zone Delegate Page and appear on the Admin
-- Kings Pass page.
-- ---------------------------------------------------------------------------

-- Update all registrations linked to confirmed payment submissions that are
-- not yet marked paid. Use the submission's confirmed_at as the confirmation
-- timestamp, falling back to the submission's created_at.
update public.registrations r
set payment_status = 'paid',
    payment_submission_id = null,
    payment_confirmed_at = coalesce(ps.confirmed_at, ps.created_at)
from public.payment_submission_participants sp
join public.payment_submissions ps on ps.id = sp.submission_id
where r.id = sp.registration_id
  and ps.status = 'confirmed'
  and (r.payment_status <> 'paid' or r.payment_confirmed_at is null);

-- Clear any stale payment_submission_id still carried on registrations linked
-- to confirmed submissions (should already be null from the update above, but
-- this catches edge cases).
update public.registrations r
set payment_submission_id = null
from public.payment_submission_participants sp
join public.payment_submissions ps on ps.id = sp.submission_id
where r.id = sp.registration_id
  and ps.status = 'confirmed'
  and r.payment_submission_id is not null;

-- ---------------------------------------------------------------------------
-- Add registrations to supabase_realtime publication (idempotent).
-- Ensures real-time subscriptions on payment_status changes fire for the
-- Zone Delegates and Admin Kings Pass pages going forward.
-- ---------------------------------------------------------------------------
do $$
declare
  v_table text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach v_table in array array[
      'registrations',
      'zones',
      'zone_registration_capacity',
      'registration_allocations',
      'payment_submissions',
      'payment_submission_participants',
      'zone_registration_payments'
    ]
    loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = v_table
      ) then
        execute format('alter publication supabase_realtime add table public.%I', v_table);
      end if;
    end loop;
  end if;
end
$$;

commit;
