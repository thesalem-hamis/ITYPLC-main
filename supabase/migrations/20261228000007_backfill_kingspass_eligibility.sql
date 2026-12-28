-- Backfill King's Pass eligibility for all paid registrations.
-- Payments confirmed before the kingspass_eligible column was added (2026-12-25)
-- or through flows that didn't call set_kingspass_eligibility may have
-- kingspass_eligible = false despite being paid.

update public.registrations
set kingspass_eligible = true,
    updated_at = now()
where payment_status = 'paid'
  and kingspass_eligible = false;
