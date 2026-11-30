-- ITYPLC 2027 - Phase 4: staff provisioning.
-- Profiles are created only by the `provision-staff` Edge Function (service role), which
-- calls this function so the profile and its audit entry are written atomically.
-- Clients (anon / authenticated) cannot execute it.

create function public.provision_staff_profile(
  p_user_id   uuid,
  p_full_name text,
  p_role      public.app_role,
  p_zone_id   smallint,
  p_actor_id  uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_full_name is null or btrim(p_full_name) = '' then
    raise exception 'full_name is required';
  end if;

  -- profiles_zone_matches_role enforces: hq_admin has no zone, zone_staff has exactly one.
  insert into public.profiles (id, full_name, role, zone_id)
  values (p_user_id, btrim(p_full_name), p_role, p_zone_id);

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, zone_id, metadata)
  values (
    p_actor_id, 'staff.provisioned', 'profile', p_user_id, p_zone_id,
    jsonb_build_object('role', p_role, 'source', 'edge_function')
  );
end;
$$;

revoke all on function public.provision_staff_profile(uuid, text, public.app_role, smallint, uuid)
  from public, anon, authenticated;
grant execute on function public.provision_staff_profile(uuid, text, public.app_role, smallint, uuid)
  to service_role;