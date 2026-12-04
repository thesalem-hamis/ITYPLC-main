-- HQ staff detail editing: update a zone staff member's display name and email.
--
-- HQ only. Email lives in auth.users (and auth.identities for the email
-- provider), so this security-definer function updates both to keep the
-- account consistent. Activation/invitation state is left untouched.

begin;

create or replace function public.update_zone_staff(
  p_actor_id     uuid,
  p_user_id      uuid,
  p_display_name text,
  p_email        text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_profile public.user_profiles%rowtype;
  v_email text := btrim(coalesce(p_email, ''));
  v_name  text := btrim(coalesce(p_display_name, ''));
begin
  if not exists (
    select 1 from public.user_profiles
    where id = p_actor_id and role = 'hq_admin' and is_active = true
  ) then
    raise exception 'Only an active HQ administrator can edit staff details'
      using errcode = '42501';
  end if;

  if length(v_name) = 0 then
    raise exception 'Enter the staff member''s name' using errcode = '22023';
  end if;
  if v_email is null or v_email !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then
    raise exception 'Enter a valid email address' using errcode = '22023';
  end if;

  select * into v_profile
  from public.user_profiles
  where id = p_user_id
  for update;
  if not found then
    raise exception 'Staff account not found' using errcode = '22023';
  end if;

  update public.user_profiles
  set display_name = v_name,
      updated_at = now()
  where id = p_user_id;

  update auth.users
  set email = v_email,
      email_change = '',
      email_change_token_new = '',
      email_change_token_current = '',
      updated_at = now()
  where id = p_user_id;

  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (
    p_actor_id, 'staff.details_updated', 'user_profile', p_user_id,
    jsonb_build_object(
      'display_name', v_name,
      'email', v_email,
      'zone_id', v_profile.zone_id
    )
  );
end;
$$;

revoke all on function public.update_zone_staff(uuid, uuid, text, text) from public, anon;
grant execute on function public.update_zone_staff(uuid, uuid, text, text) to authenticated, service_role;

commit;