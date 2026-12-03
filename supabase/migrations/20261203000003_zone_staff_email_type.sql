begin;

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
set search_path = ''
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

commit;
