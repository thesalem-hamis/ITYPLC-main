begin;

alter table public.registrations
  drop constraint if exists registrations_registration_source_check;

alter table public.registrations
  add constraint registrations_registration_source_check
  check (registration_source in ('public', 'zone_ui', 'zone_bulk_upload'));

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
      'Teens Church Coordinator', 'Youth Church Coordinator', 'TeeVo Club President',
      'TeeVo Club Leader/Executive', 'Royalties Fellowship Leader', 'Cell Leader',
      'Nominated Delegate'
    )
    and title in ('Brother', 'Sister', 'Pastor', 'Deacon', 'Deaconess')
    and age_group in ('13–18', '19–25', '26–35', '36–above')
    and payment_status in ('paid', 'unpaid')
  );

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (
       select 1
       from pg_publication_tables
       where pubname = 'supabase_realtime'
         and schemaname = 'public'
         and tablename = 'registrations'
     ) then
    alter publication supabase_realtime add table public.registrations;
  end if;
end
$$;

commit;
