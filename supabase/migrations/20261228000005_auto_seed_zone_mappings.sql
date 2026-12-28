-- Auto-create King's Pass classification mappings for every new zone.
-- Prevents "Unmapped category" for delegates in zones added after the seed.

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
        ('Nominated Delegate', 'International Delegate Nominee', null, '["Purple","Pink"]'::jsonb)
    ) as m(designation, ticket_category, ticket_id, colour_scheme)
    on conflict (zone_id, designation) do nothing;

    return new;
end;
$$;

drop trigger if exists trg_seed_kingspass_mappings on public.zones;

create trigger trg_seed_kingspass_mappings
after insert on public.zones
for each row
execute function public.seed_kingspass_mappings_for_zone();
