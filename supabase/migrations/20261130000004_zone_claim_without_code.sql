-- First-time zone activation without an authorization code.
--
-- Flow: the zone representative enters their permanent Zone ID, then an email
-- and a password. The Edge Function creates the Supabase Auth identity and this
-- function atomically links it to the zone. The zone is locked for the duration
-- so it can only be claimed once.
--
-- Security note: knowing the Zone ID is enough to claim an *unactivated* zone.
-- Only zones that HQ has not yet activated are affected; once activated, normal
-- individual staff sign-in applies.

begin;

create or replace function public.claim_zone(
  p_zone_id uuid,
  p_auth_user_id uuid,
  p_email text,
  p_display_name text default null
)
returns table (success boolean, zone_id uuid, error text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_email text;
begin
  select lower(u.email) into v_email
  from auth.users u
  where u.id = p_auth_user_id;

  if v_email is null then
    return query select false, null::uuid, 'Account not found'::text;
    return;
  end if;

  if p_email is null or length(trim(p_email)) < 5 or position('@' in p_email) = 0 then
    return query select false, null::uuid, 'A valid email is required'::text;
    return;
  end if;

  -- Lock the zone so two first-time claims cannot both succeed.
  perform 1
  from public.zones z
  where z.id = p_zone_id
    and z.is_active = true
    and z.is_activated = false
  for update;

  if not found then
    return query select false, null::uuid, 'Zone is inactive or already activated'::text;
    return;
  end if;

  if exists (select 1 from public.user_profiles up where up.id = p_auth_user_id) then
    return query select false, null::uuid, 'This account already has a profile'::text;
    return;
  end if;

  insert into public.user_profiles (
    id, role, zone_id, display_name, is_active, activated_at
  )
  values (
    p_auth_user_id, 'zone_admin', p_zone_id,
    nullif(trim(coalesce(p_display_name, '')), ''), true, now()
  );

  update public.zones
  set is_activated = true,
      activated_at = now(),
      admin_email = lower(trim(p_email))
  where id = p_zone_id;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (p_auth_user_id, 'zone.activated', 'zone', p_zone_id,
          jsonb_build_object('email', lower(trim(p_email))));

  return query select true, p_zone_id, null::text;

exception
  when unique_violation then
    return query select false, null::uuid, 'This zone or account is already assigned'::text;
end;
$$;

revoke all on function public.claim_zone(uuid, uuid, text, text) from public, anon;
grant execute on function public.claim_zone(uuid, uuid, text, text) to service_role;

commit;