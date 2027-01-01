-- Zone registration & activation: individual staff accounts.
--
-- Adds, without touching the seeded zones or their permanent Zone IDs:
--   * per-staff status on user_profiles (separate from zone activation)
--   * multiple zone_admin profiles per zone (John / Mary / David ...)
--   * a `kind` on zone_activation_codes so one table serves both first-time
--     zone activation and individual staff invitations
--   * atomic RPCs for claiming an activation/invitation and for HQ staff management
--   * RLS so a deactivated staff member loses every zone-scoped privilege
--
-- The Supabase Auth identities themselves are created by the Edge Functions
-- (service role); these RPCs only ever link an existing auth user to a profile.

begin;

-- ------------------------------------------------------------------
-- 1. Per-staff fields
-- ------------------------------------------------------------------
alter table public.user_profiles
  add column if not exists display_name text,
  add column if not exists is_active boolean not null default true,
  add column if not exists activated_at timestamptz,
  add column if not exists invited_at timestamptz;

-- A zone may have several individually authenticated staff members.
drop index if exists public.idx_user_profiles_one_zone_admin_per_zone;

create index if not exists idx_user_profiles_active
  on public.user_profiles(zone_id, is_active);

-- ------------------------------------------------------------------
-- 2. Activation codes: zone activation vs staff invitation
-- ------------------------------------------------------------------
alter table public.zone_activation_codes
  add column if not exists kind text not null default 'zone_activation',
  add column if not exists display_name text;

do $$
begin
  alter table public.zone_activation_codes
    add constraint zone_activation_codes_kind_check
    check (kind in ('zone_activation', 'staff_invitation'));
exception
  when duplicate_object then null;
end $$;

create index if not exists idx_zone_activation_codes_kind
  on public.zone_activation_codes(kind, used_at);

-- ------------------------------------------------------------------
-- 3. Deactivated staff lose all zone-scoped privileges
-- ------------------------------------------------------------------
create or replace function public.is_zone_admin()
returns boolean
language sql
stable
security definer
set search_path = 'public, extensions'
as $$
  select exists (
    select 1
    from public.user_profiles up
    where up.id = (select auth.uid())
      and up.role = 'zone_admin'
      and up.zone_id is not null
      and up.is_active = true
  );
$$;

revoke all on function public.is_zone_admin() from public, anon;
grant execute on function public.is_zone_admin() to authenticated, service_role;

-- ------------------------------------------------------------------
-- 4. Atomic first-time zone activation
--    Called by the `zone-activate` Edge Function after it has created
--    the Supabase Auth identity. The row lock on the code makes a
--    double claim impossible.
-- ------------------------------------------------------------------
create or replace function public.claim_zone_activation(
  p_code text,
  p_auth_user_id uuid,
  p_display_name text default null
)
returns table (success boolean, zone_id uuid, error text)
language plpgsql
security definer
set search_path = 'public, extensions'
as $$
declare
  v_code public.zone_activation_codes%rowtype;
  v_email text;
begin
  select *
  into v_code
  from public.zone_activation_codes
  where code_hash = encode(digest(trim(p_code), 'sha256'), 'hex')
    and kind = 'zone_activation'
    and used_at is null
    and expires_at > now()
  for update;

  if not found then
    return query select false, null::uuid, 'Invalid or expired authorization code'::text;
    return;
  end if;

  select lower(u.email) into v_email
  from auth.users u
  where u.id = p_auth_user_id;

  if v_email is null or v_email <> lower(v_code.email) then
    return query select false, null::uuid, 'This code is not authorized for this account'::text;
    return;
  end if;

  -- Locks the zone so two codes cannot activate it concurrently.
  perform 1
  from public.zones z
  where z.id = v_code.zone_id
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
    p_auth_user_id, 'zone_admin', v_code.zone_id,
    nullif(trim(coalesce(p_display_name, '')), ''), true, now()
  );

  update public.zones
  set is_activated = true,
      activated_at = now(),
      admin_email = v_email
  where id = v_code.zone_id;

  update public.zone_activation_codes
  set auth_user_id = p_auth_user_id,
      used_at = now()
  where id = v_code.id;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (p_auth_user_id, 'zone.activated', 'zone', v_code.zone_id,
          jsonb_build_object('zone_id_code', v_code.zone_id));

  return query select true, v_code.zone_id, null::text;

exception
  when unique_violation then
    return query select false, null::uuid, 'This zone or account is already assigned'::text;
end;
$$;

revoke all on function public.claim_zone_activation(text, uuid, text) from public, anon;
grant execute on function public.claim_zone_activation(text, uuid, text) to service_role;

-- ------------------------------------------------------------------
-- 5. HQ invites an individual staff member
-- ------------------------------------------------------------------
create or replace function public.invite_zone_staff(
  p_zone_id uuid,
  p_email text,
  p_display_name text,
  p_expires_at timestamptz,
  p_actor_id uuid
)
returns text
language plpgsql
security definer
set search_path = 'public, extensions'
as $$
declare
  generated_code text;
begin
  if not exists (
    select 1 from public.user_profiles
    where id = p_actor_id and role = 'hq_admin'
  ) then
    raise exception 'Only HQ administrators can invite staff';
  end if;

  if p_email is null or length(trim(p_email)) < 5 or position('@' in p_email) = 0 then
    raise exception 'A valid staff email is required';
  end if;

  if p_expires_at is null or p_expires_at <= now() then
    raise exception 'Invitation expiry must be in the future';
  end if;

  perform 1
  from public.zones
  where id = p_zone_id
    and is_active = true
    and is_activated = true
  for update;

  if not found then
    raise exception 'Zone does not exist, is inactive, or is not activated yet';
  end if;

  -- Replace any older unused invitation for the same zone + email.
  update public.zone_activation_codes
  set used_at = now()
  where zone_id = p_zone_id
    and kind = 'staff_invitation'
    and lower(email) = lower(trim(p_email))
    and used_at is null;

  generated_code := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');

  insert into public.zone_activation_codes (
    zone_id, email, display_name, kind, code_hash, expires_at
  )
  values (
    p_zone_id, lower(trim(p_email)), nullif(trim(coalesce(p_display_name, '')), ''),
    'staff_invitation',
    encode(digest(generated_code, 'sha256'), 'hex'),
    p_expires_at
  );

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (p_actor_id, 'staff.invited', 'zone', p_zone_id,
          jsonb_build_object('email', lower(trim(p_email))));

  return generated_code;
end;
$$;

revoke all on function public.invite_zone_staff(uuid, text, text, timestamptz, uuid) from public, anon;
grant execute on function public.invite_zone_staff(uuid, text, text, timestamptz, uuid) to service_role;

-- ------------------------------------------------------------------
-- 6. Atomic staff invitation claim
-- ------------------------------------------------------------------
create or replace function public.claim_staff_invitation(
  p_code text,
  p_auth_user_id uuid,
  p_display_name text default null
)
returns table (success boolean, zone_id uuid, error text)
language plpgsql
security definer
set search_path = 'public, extensions'
as $$
declare
  v_code public.zone_activation_codes%rowtype;
  v_email text;
begin
  select *
  into v_code
  from public.zone_activation_codes
  where code_hash = encode(digest(trim(p_code), 'sha256'), 'hex')
    and kind = 'staff_invitation'
    and used_at is null
    and expires_at > now()
  for update;

  if not found then
    return query select false, null::uuid, 'Invalid or expired invitation'::text;
    return;
  end if;

  select lower(u.email) into v_email
  from auth.users u
  where u.id = p_auth_user_id;

  if v_email is null or v_email <> lower(v_code.email) then
    return query select false, null::uuid, 'This invitation is not authorized for this account'::text;
    return;
  end if;

  perform 1
  from public.zones z
  where z.id = v_code.zone_id
    and z.is_active = true
    and z.is_activated = true
  for update;

  if not found then
    return query select false, null::uuid, 'Zone is inactive or not activated'::text;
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
    p_auth_user_id, 'zone_admin', v_code.zone_id,
    coalesce(nullif(trim(coalesce(p_display_name, '')), ''), nullif(trim(v_code.display_name), '')),
    true, now()
  );

  update public.zone_activation_codes
  set auth_user_id = p_auth_user_id,
      used_at = now()
  where id = v_code.id;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (p_auth_user_id, 'staff.activated', 'user_profile', p_auth_user_id,
          jsonb_build_object('zone_id', v_code.zone_id));

  return query select true, v_code.zone_id, null::text;

exception
  when unique_violation then
    return query select false, null::uuid, 'This account is already assigned'::text;
end;
$$;

revoke all on function public.claim_staff_invitation(text, uuid, text) from public, anon;
grant execute on function public.claim_staff_invitation(text, uuid, text) to service_role;

-- ------------------------------------------------------------------
-- 7. HQ staff management
-- ------------------------------------------------------------------
create or replace function public.set_staff_active(
  p_user_id uuid,
  p_is_active boolean,
  p_actor_id uuid
)
returns void
language plpgsql
security definer
set search_path = 'public, extensions'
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

  if p_is_active = false then
    if (
      select count(*)
      from public.user_profiles
      where zone_id = v_zone and role = 'zone_admin' and is_active = true
    ) <= 1 then
      raise exception 'Cannot deactivate the last active staff member for this zone';
    end if;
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

create or replace function public.get_zone_staff(p_zone_id uuid)
returns table (
  user_id uuid,
  display_name text,
  email text,
  is_active boolean,
  activated_at timestamptz,
  invited_at timestamptz,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = 'public, extensions'
as $$
begin
  if not public.is_hq_admin()
     and not (public.is_zone_admin() and public.current_app_zone_id() = p_zone_id) then
    raise exception 'Not authorized to view this zone''s staff';
  end if;

  return query
  select p.id, p.display_name, u.email::text, p.is_active,
         p.activated_at, p.invited_at, p.created_at
  from public.user_profiles p
  join auth.users u on u.id = p.id
  where p.zone_id = p_zone_id and p.role = 'zone_admin'
  order by p.created_at;
end;
$$;

revoke all on function public.get_zone_staff(uuid) from public, anon;
grant execute on function public.get_zone_staff(uuid) to authenticated;

create or replace function public.get_zone_activation_history(p_zone_id uuid)
returns table (
  code_id uuid,
  email text,
  kind text,
  display_name text,
  created_at timestamptz,
  expires_at timestamptz,
  used_at timestamptz,
  auth_user_id uuid
)
language plpgsql
security definer
set search_path = 'public, extensions'
as $$
begin
  if not public.is_hq_admin() then
    raise exception 'Only HQ administrators can view activation history';
  end if;

  return query
  select c.id, c.email, c.kind, c.display_name,
         c.created_at, c.expires_at, c.used_at, c.auth_user_id
  from public.zone_activation_codes c
  where c.zone_id = p_zone_id
  order by c.created_at desc;
end;
$$;

revoke all on function public.get_zone_activation_history(uuid) from public, anon;
grant execute on function public.get_zone_activation_history(uuid) to authenticated;

-- ------------------------------------------------------------------
-- 8. Zone admins can read colleagues in their own zone
-- ------------------------------------------------------------------
drop policy if exists profiles_zone_read_own_zone on public.user_profiles;

create policy profiles_zone_read_own_zone
  on public.user_profiles
  for select
  to authenticated
  using (
    public.is_zone_admin()
    and zone_id = public.current_app_zone_id()
  );

-- Zone activation codes must not invalidate pending staff invitations.
create or replace function public.issue_zone_activation_code(
  p_zone_id uuid,
  p_email text,
  p_expires_at timestamptz
)
returns text
language plpgsql
security definer
set search_path = 'public, extensions'
as $$
declare
  generated_code text;
begin
  if not public.is_hq_admin() then
    raise exception 'Only HQ administrators can issue activation codes';
  end if;

  if p_email is null or length(trim(p_email)) < 5 then
    raise exception 'A valid administrator email is required';
  end if;

  if p_expires_at is null or p_expires_at <= now() then
    raise exception 'Activation expiry must be in the future';
  end if;

  perform 1
  from public.zones
  where id = p_zone_id
    and is_active = true
    and is_activated = false
  for update;

  if not found then
    raise exception 'Zone does not exist, is inactive, or is already activated';
  end if;

  -- Invalidate older unused zone-activation codes only (never staff invitations).
  update public.zone_activation_codes
  set used_at = now()
  where zone_id = p_zone_id
    and kind = 'zone_activation'
    and used_at is null;

  generated_code := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');

  insert into public.zone_activation_codes (
    zone_id, email, kind, code_hash, expires_at
  )
  values (
    p_zone_id, lower(trim(p_email)), 'zone_activation',
    encode(digest(generated_code, 'sha256'), 'hex'),
    p_expires_at
  );

  return generated_code;
end;
$$;

revoke all on function public.issue_zone_activation_code(uuid, text, timestamptz) from public, anon;
grant execute on function public.issue_zone_activation_code(uuid, text, timestamptz) to authenticated;

commit;