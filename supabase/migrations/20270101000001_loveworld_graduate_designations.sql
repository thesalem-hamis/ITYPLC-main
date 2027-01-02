begin;

-- 1. Update registration_fee() to include the five new Graduate designations.
create or replace function public.registration_fee(p_designation text)
returns integer
language sql
immutable
parallel safe
set search_path = ''
as $$
  select case p_designation
    when 'Zonal Manager' then 25
    when 'Love World Graduate Network Coordinator/Leader' then 25
    when 'Inner City Missions for Youth Coordinator/Leader' then 25
    when 'Loveworld Graduate Regional Coordinator' then 25
    when 'Loveworld Graduate Zonal Coordinator' then 25
    when 'Group Pastor' then 20
    when 'Teens Church Pastor' then 20
    when 'Youth Church Pastor' then 20
    when 'Teens Church Coordinator' then 20
    when 'Youth Church Coordinator' then 20
    when 'TeeVo Club President' then 10
    when 'TeeVo Club Leader/Executive' then 10
    when 'Royalties Fellowship Leader' then 10
    when 'Cell Leader' then 10
    when 'Loveworld Graduate Group Coordinator' then 10
    when 'Loveworld Graduate Church Coordinator' then 10
    when 'Nominated Delegate' then 5
    when 'Loveworld Graduate Network Leader' then 5
    else null
  end;
$$;

-- 2. Update the zone_insert RLS policy to allow the new designations.
drop policy if exists registrations_zone_insert on public.registrations;
create policy registrations_zone_insert
  on public.registrations
  for insert
  to authenticated
  with check (
    public.is_zone_admin()
    and zone_id = public.current_app_zone_id()
    and registration_source = 'zone_ui'
    and registration_status = 'registered'
    and length(trim(first_name)) between 1 and 60
    and length(trim(surname)) between 1 and 60
    and length(trim(coalesce(kingschat_username, ''))) between 1 and 50
    and designation in (
      'Zonal Manager', 'Group Pastor', 'Teens Church Pastor', 'Youth Church Pastor',
      'Love World Graduate Network Coordinator/Leader',
      'Inner City Missions for Youth Coordinator/Leader',
      'Teens Church Coordinator', 'Youth Church Coordinator', 'TeeVo Club President',
      'TeeVo Club Leader/Executive', 'Royalties Fellowship Leader', 'Cell Leader',
      'Nominated Delegate',
      'Loveworld Graduate Regional Coordinator',
      'Loveworld Graduate Zonal Coordinator',
      'Loveworld Graduate Group Coordinator',
      'Loveworld Graduate Church Coordinator',
      'Loveworld Graduate Network Leader'
    )
    and title in ('Brother', 'Sister', 'Pastor', 'Deacon', 'Deaconess')
    and age_group in ('13–18', '19–25', '26–35', '36–above')
    and payment_status = 'unpaid'
    and payment_submission_id is null
    and payment_confirmed_at is null
  );

-- 3. Update the auto-seed trigger to include the new designations for new zones.
create or replace function public.seed_kingspass_mappings_for_zone()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
    insert into public.kings_pass_classification_mapping (
        zone_id, designation, ticket_category, ticket_id, colour_scheme, is_active
    )
    select new.id, m.designation, m.ticket_category, m.ticket_id, m.colour_scheme, true
    from (values
        ('Zonal Manager', 'Zonal Manager', null, '["Green"]'::jsonb),
        ('Teens Church Pastor', 'Teens Church Pastor', null, '["Green"]'::jsonb),
        ('Teens Church Coordinator', 'Teens Church Coordinator', null, '["Green"]'::jsonb),
        ('TeeVo Club President', 'TeeVo Club President', null, '["Blue"]'::jsonb),
        ('Royalties Fellowship Leader', 'Royalties Fellowship Leader', null, '["Blue"]'::jsonb),
        ('Cell Leader', 'Cell Leader', null, '["Blue"]'::jsonb),
        ('Nominated Delegate', 'Nominated Delegates & Others', null, '["Purple"]'::jsonb),
        ('Group Pastor', 'Group Pastor', null, '["Red","Yellow"]'::jsonb),
        ('Youth Church Pastor', 'Youth Church Pastor', null, '["Green","Pink"]'::jsonb),
        ('Youth Church Coordinator', 'Youth Church Coordinator', null, '["Green","Pink"]'::jsonb),
        ('Love World Graduate Network Coordinator/Leader', 'Loveworld Graduate Network Coordinator/Leader', null, '["Red","Yellow"]'::jsonb),
        ('Inner City Missions for Youth Coordinator/Leader', 'Inner City Missions for Youth Coordinator/Leader', null, '["Red","Yellow"]'::jsonb),
        ('TeeVo Club President', 'International Delegate TeeVo Club President', null, '["Blue","Yellow"]'::jsonb),
        ('TeeVo Club Leader/Executive', 'TeeVo Club Leader/Executive', null, '["Blue","Yellow"]'::jsonb),
        ('TeeVo Club Leader/Executive', 'International Delegate TeeVo Club Leader/Executive', null, '["Blue","Yellow"]'::jsonb),
        ('Royalties Fellowship Leader', 'International Delegate Royalties Fellowship Leader', null, '["Blue","Yellow"]'::jsonb),
        ('Cell Leader', 'International Delegate Cell Leader', null, '["Blue","Yellow"]'::jsonb),
        ('Nominated Delegate', 'International Delegate Nominee', null, '["Purple","Pink"]'::jsonb),
        ('Loveworld Graduate Regional Coordinator', 'Loveworld Graduate Regional Coordinator', null, '["Red","Yellow"]'::jsonb),
        ('Loveworld Graduate Zonal Coordinator', 'Loveworld Graduate Zonal Coordinator', null, '["Red","Yellow"]'::jsonb),
        ('Loveworld Graduate Group Coordinator', 'Loveworld Graduate Group Coordinator', null, '["Red","Yellow"]'::jsonb),
        ('Loveworld Graduate Church Coordinator', 'Loveworld Graduate Church Coordinator', null, '["Red","Yellow"]'::jsonb),
        ('Loveworld Graduate Network Leader', 'Loveworld Graduate Network Leader', null, '["Red","Yellow"]'::jsonb)
    ) as m(designation, ticket_category, ticket_id, colour_scheme)
    on conflict (zone_id, designation) do nothing;

    return new;
end;
$$;

-- 4. Seed the new designations into existing zones that don't already have them.
insert into public.kings_pass_classification_mapping (
    zone_id, designation, ticket_category, ticket_id, colour_scheme, is_active
)
select z.id, m.designation, m.ticket_category, null, m.colour_scheme, true
from public.zones z
cross join (values
    ('Loveworld Graduate Regional Coordinator', 'Loveworld Graduate Regional Coordinator', '["Red","Yellow"]'::jsonb),
    ('Loveworld Graduate Zonal Coordinator', 'Loveworld Graduate Zonal Coordinator', '["Red","Yellow"]'::jsonb),
    ('Loveworld Graduate Group Coordinator', 'Loveworld Graduate Group Coordinator', '["Red","Yellow"]'::jsonb),
    ('Loveworld Graduate Church Coordinator', 'Loveworld Graduate Church Coordinator', '["Red","Yellow"]'::jsonb),
    ('Loveworld Graduate Network Leader', 'Loveworld Graduate Network Leader', '["Red","Yellow"]'::jsonb)
) as m(designation, ticket_category, colour_scheme)
on conflict (zone_id, designation) do nothing;

commit;
