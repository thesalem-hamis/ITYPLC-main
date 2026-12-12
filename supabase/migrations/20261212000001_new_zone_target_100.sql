begin;

-- ---------------------------------------------------------------------------
-- Add NEW ZONE (ITY-Z105) with a 2027 delegate target of 100.
-- The row existed only as a commented-out seed line in the consolidated
-- schema migration, so it was never created. The zone starts unactivated:
-- its representative claims it at /zone/login with the Zone ID.
-- ---------------------------------------------------------------------------

insert into public.zones (name, slug, is_active, zone_id_code)
values ('NEW ZONE', 'new-zone', true, 'ITY-Z105')
on conflict (zone_id_code) do nothing;

insert into public.zone_delegate_targets (zone_id, target)
select z.id, 100
from public.zones z
where z.zone_id_code = 'ITY-Z105'
on conflict (zone_id) do update set target = excluded.target, updated_at = now();

insert into public.zone_registration_capacity (zone_id)
select z.id
from public.zones z
where z.zone_id_code = 'ITY-Z105'
on conflict (zone_id) do nothing;

commit;
