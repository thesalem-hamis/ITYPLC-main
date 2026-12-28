-- Comprehensive fix: ensure every zone has all 18 classification mappings,
-- then re-classify all paid registrations that still lack a ticket category.

-- 1. Insert missing mappings for ALL zones (safe: on conflict do nothing)
insert into public.kings_pass_classification_mapping (
    zone_id, designation, ticket_category, ticket_id, colour_scheme, is_active
)
select z.id, m.designation, m.ticket_category, m.ticket_id, m.colour_scheme, true
from public.zones z
cross join (values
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

-- 2. Re-classify all paid registrations that still lack a category
do $$
declare
    reg record;
begin
    for reg in
        select r.id
        from public.registrations r
        where r.payment_status = 'paid'
          and r.kingspass_ticket_category is null
          and r.designation is not null
          and r.zone_id is not null
    loop
        perform public.classify_kingspass_registration(reg.id);
    end loop;
end $$;
