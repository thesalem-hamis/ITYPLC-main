begin;

-- ---------------------------------------------------------------------------
-- 2027 delegate targets per zone (ITYPLC 2027 Delegate Targets; total 30,000).
-- HQ can adjust a target; zones see their own target read-only. Registered
-- counts are always live from registrations (see zone_delegate_progress).
-- ---------------------------------------------------------------------------

create table if not exists public.zone_delegate_targets (
  zone_id uuid primary key references public.zones(id) on delete cascade,
  target integer not null check (target >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.zone_delegate_targets enable row level security;

drop policy if exists zone_delegate_targets_read on public.zone_delegate_targets;
create policy zone_delegate_targets_read on public.zone_delegate_targets
  for select to authenticated
  using (
    public.is_hq_admin()
    or (public.is_zone_admin() and zone_id = public.current_app_zone_id())
  );

drop policy if exists zone_delegate_targets_hq_write on public.zone_delegate_targets;
create policy zone_delegate_targets_hq_write on public.zone_delegate_targets
  for all to authenticated
  using (public.is_hq_admin())
  with check (public.is_hq_admin());

grant select, insert, update on public.zone_delegate_targets to authenticated;

-- Seed: S/N in the published target list matches ITY-Z001..ITY-Z104 in order.
insert into public.zone_delegate_targets (zone_id, target)
select z.id, v.target
from public.zones z
join (values
    ('ITY-Z001', 200),
    ('ITY-Z002', 200),
    ('ITY-Z003', 500),
    ('ITY-Z004', 400),
    ('ITY-Z005', 600),
    ('ITY-Z006', 40),
    ('ITY-Z007', 10),
    ('ITY-Z008', 20),
    ('ITY-Z009', 500),
    ('ITY-Z010', 300),
    ('ITY-Z011', 40),
    ('ITY-Z012', 40),
    ('ITY-Z013', 100),
    ('ITY-Z014', 250),
    ('ITY-Z015', 40),
    ('ITY-Z016', 40),
    ('ITY-Z017', 40),
    ('ITY-Z018', 200),
    ('ITY-Z019', 150),
    ('ITY-Z020', 190),
    ('ITY-Z021', 190),
    ('ITY-Z022', 190),
    ('ITY-Z023', 190),
    ('ITY-Z024', 150),
    ('ITY-Z025', 170),
    ('ITY-Z026', 10),
    ('ITY-Z027', 200),
    ('ITY-Z028', 200),
    ('ITY-Z029', 20),
    ('ITY-Z030', 20),
    ('ITY-Z031', 20),
    ('ITY-Z032', 40),
    ('ITY-Z033', 20),
    ('ITY-Z034', 20),
    ('ITY-Z035', 20),
    ('ITY-Z036', 20),
    ('ITY-Z037', 20),
    ('ITY-Z038', 1200),
    ('ITY-Z039', 1200),
    ('ITY-Z040', 1200),
    ('ITY-Z041', 1200),
    ('ITY-Z042', 1700),
    ('ITY-Z043', 1700),
    ('ITY-Z044', 1700),
    ('ITY-Z045', 1200),
    ('ITY-Z046', 1200),
    ('ITY-Z047', 1700),
    ('ITY-Z048', 1100),
    ('ITY-Z049', 200),
    ('ITY-Z050', 40),
    ('ITY-Z051', 500),
    ('ITY-Z052', 200),
    ('ITY-Z053', 600),
    ('ITY-Z054', 500),
    ('ITY-Z055', 200),
    ('ITY-Z056', 200),
    ('ITY-Z057', 200),
    ('ITY-Z058', 200),
    ('ITY-Z059', 200),
    ('ITY-Z060', 200),
    ('ITY-Z061', 200),
    ('ITY-Z062', 200),
    ('ITY-Z063', 200),
    ('ITY-Z064', 20),
    ('ITY-Z065', 500),
    ('ITY-Z066', 500),
    ('ITY-Z067', 500),
    ('ITY-Z068', 20),
    ('ITY-Z069', 60),
    ('ITY-Z070', 60),
    ('ITY-Z071', 60),
    ('ITY-Z072', 60),
    ('ITY-Z073', 20),
    ('ITY-Z074', 400),
    ('ITY-Z075', 400),
    ('ITY-Z076', 400),
    ('ITY-Z077', 400),
    ('ITY-Z078', 400),
    ('ITY-Z079', 400),
    ('ITY-Z080', 200),
    ('ITY-Z081', 200),
    ('ITY-Z082', 200),
    ('ITY-Z083', 200),
    ('ITY-Z084', 200),
    ('ITY-Z085', 40),
    ('ITY-Z086', 20),
    ('ITY-Z087', 20),
    ('ITY-Z088', 20),
    ('ITY-Z089', 20),
    ('ITY-Z090', 20),
    ('ITY-Z091', 20),
    ('ITY-Z092', 20),
    ('ITY-Z093', 20),
    ('ITY-Z094', 20),
    ('ITY-Z095', 20),
    ('ITY-Z096', 20),
    ('ITY-Z097', 20),
    ('ITY-Z098', 20),
    ('ITY-Z099', 20),
    ('ITY-Z100', 100),
    ('ITY-Z101', 20),
    ('ITY-Z102', 20),
    ('ITY-Z103', 20),
    ('ITY-Z104', 20)
) as v(zone_id_code, target) on v.zone_id_code = z.zone_id_code
on conflict (zone_id) do update set target = excluded.target, updated_at = now();

-- Live progress per zone (security invoker: RLS still applies).
drop view if exists public.zone_delegate_progress;

create view public.zone_delegate_progress
with (security_invoker = true) as
select
  z.id as zone_id,
  z.name as zone_name,
  z.zone_id_code,
  coalesce(t.target, 0) as target,
  count(r.id)::integer as registered,
  greatest(coalesce(t.target, 0) - count(r.id)::integer, 0) as remaining,
  case when coalesce(t.target, 0) > 0
    then round(count(r.id)::numeric * 100 / t.target, 1)
    else 0
  end as pct
from public.zones z
left join public.zone_delegate_targets t on t.zone_id = z.id
left join public.registrations r
  on r.zone_id = z.id and r.registration_status = 'registered'
where public.is_hq_admin()
   or (public.is_zone_admin() and z.id = public.current_app_zone_id())
group by z.id, z.name, z.zone_id_code, t.target;

grant select on public.zone_delegate_progress to authenticated;

-- Realtime: publish target edits so open dashboards refresh live.
do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1
       from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'zone_delegate_targets'
     ) then
    alter publication supabase_realtime add table public.zone_delegate_targets;
  end if;
end
$$;

commit;
