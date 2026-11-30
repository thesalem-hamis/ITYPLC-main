-- Bootstrap the FIRST HQ administrator.
--
-- The `protect_user_profile_admin_fields` trigger only allows profile inserts by an
-- existing HQ admin, so the very first one has to be created by a trusted role.
-- Run this once in the Supabase SQL editor (which runs as `postgres`, where
-- auth.uid() is null and the trigger allows the insert).
--
-- Steps:
--   1. Create the login: Dashboard > Authentication > Users > Add user
--      (or let the person sign up), and confirm the email.
--   2. Set the email below to that user's address.
--   3. Run this file.
--
-- Zone admins are created afterwards either by an HQ admin (insert into
-- public.user_profiles with role 'zone_admin' and a zone_id) or by the
-- activation-code flow: public.issue_zone_activation_code(...) then
-- public.activate_zone_admin(code) from the signed-in zone admin account.

begin;

insert into public.user_profiles (id, role, zone_id)
select u.id, 'hq_admin', null
from auth.users u
where lower(u.email) = lower('hq@itplc.org')
on conflict (id) do nothing;

commit;