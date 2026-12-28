-- Fix missing King's Pass classification mappings for DALLAS ZONE USA REGION 2.
-- Some delegates in this zone show "Unmapped category" because the
-- kings_pass_classification_mapping table lacks rows for their zone + designation.

do $$
declare
    v_dallas_zone_id uuid;
begin
    select id into v_dallas_zone_id
    from public.zones
    where zone_id_code = 'ITY-Z015'
    limit 1;

    if v_dallas_zone_id is null then
        raise exception 'DALLAS ZONE USA REGION 2 (ITY-Z015) not found in public.zones';
    end if;

    -- Insert all 18 classification mappings for the Dallas zone (safe: on conflict do nothing)
    insert into public.kings_pass_classification_mapping (
        zone_id, designation, ticket_category, ticket_id, colour_scheme, is_active
    )
    select v_dallas_zone_id, m.designation, m.ticket_category, m.ticket_id, m.colour_scheme, true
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

    -- Re-classify paid registrations in Dallas zone that still lack a category
    perform public.classify_kingspass_registration(r.id)
    from public.registrations r
    where r.zone_id = v_dallas_zone_id
      and r.payment_status = 'paid'
      and r.kingspass_ticket_category is null
      and r.designation is not null;
end $$;
