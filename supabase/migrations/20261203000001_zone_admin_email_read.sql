begin;

drop policy if exists zones_public_read on public.zones;

create policy zones_public_read
  on public.zones
  for select
  to anon
  using (true);

grant select (admin_email) on public.zones to authenticated;

commit;
