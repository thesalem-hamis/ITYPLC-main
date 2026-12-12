begin;

-- ---------------------------------------------------------------------------
-- HQ may deactivate any zone staff member, including the last active one.
-- (Previously set_staff_active refused with "Cannot deactivate the last
-- active staff member for this zone".) The zone simply has no active staff
-- login until someone is reactivated or invited; activation state of the
-- zone itself is unchanged. Every change is still audit-logged.
-- ---------------------------------------------------------------------------

create or replace function public.set_staff_active(
  p_user_id uuid,
  p_is_active boolean,
  p_actor_id uuid
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_zone uuid;
begin
  if not exists (
    select 1 from public.user_profiles
    where id = p_actor_id and role = 'hq_admin'
  ) then
    raise exception 'Only HQ administrators can change staff status';
  end if;

  select zone_id into v_zone
  from public.user_profiles
  where id = p_user_id and role = 'zone_admin';

  if v_zone is null then
    raise exception 'Staff member not found';
  end if;

  update public.user_profiles
  set is_active = p_is_active
  where id = p_user_id;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (p_actor_id, 'staff.status_changed', 'user_profile', p_user_id,
          jsonb_build_object('is_active', p_is_active));
end;
$$;

revoke all on function public.set_staff_active(uuid, boolean, uuid) from public, anon;
grant execute on function public.set_staff_active(uuid, boolean, uuid) to service_role;

-- Realtime: publish profile changes so staff lists on open dialogs refresh live.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1
       from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'user_profiles'
     ) then
    alter publication supabase_realtime add table public.user_profiles;
  end if;
end
$$;

commit;
