-- Seed the reserved zones ITY-Z105 ("New Zone") and ITY-Z106 ("Other")
-- as active zones so they can be selected for registration and allocation.

insert into public.zones (name, slug, is_active, zone_id_code)
values
  ('New Zone', 'new-zone', true, 'ITY-Z105'),
  ('Other', 'other', true, 'ITY-Z106')
on conflict (zone_id_code) do update
set
  name = excluded.name,
  slug = excluded.slug,
  is_active = true;

-- Ensure capacity rows exist for the new zones
insert into public.zone_registration_capacity (zone_id, approved_spaces, used_spaces)
select id, 0, 0
from public.zones
where zone_id_code in ('ITY-Z105', 'ITY-Z106')
on conflict (zone_id) do nothing;
