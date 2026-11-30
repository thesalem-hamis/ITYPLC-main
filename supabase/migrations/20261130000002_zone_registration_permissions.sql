-- Zone administrators must be able to manage registrations in their own zone
-- (mark a participant paid/refunded, correct details). The authoritative schema
-- only grants zone admins SELECT on registrations, so the payments screen would
-- silently update 0 rows and report "not-updated". HQ admins already have a
-- for-all policy; this adds the matching zone-scoped UPDATE policy.
--
-- Idempotent: safe to run again (the policy may already exist).

begin;

drop policy if exists registrations_zone_update on public.registrations;

create policy registrations_zone_update
  on public.registrations
  for update
  to authenticated
  using (
    public.is_zone_admin()
    and zone_id = public.current_app_zone_id()
  )
  with check (
    public.is_zone_admin()
    and zone_id = public.current_app_zone_id()
  );

commit;