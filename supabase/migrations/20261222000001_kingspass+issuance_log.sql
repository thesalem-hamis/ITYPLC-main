-- Every Kings Pass issuance attempt, successful or not.
create table if not exists public.kingspass_issuances (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete cascade,
  batch_id uuid not null,
  success boolean not null,
  error_message text,
  actor_id uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists kingspass_issuances_recent_idx on public.kingspass_issuances(created_at desc);
alter table public.kingspass_issuances enable row level security;
create policy kingspass_issuances_hq on public.kingspass_issuances
  for all to authenticated using (public.is_hq_admin()) with check (public.is_hq_admin());
grant select, insert on public.kingspass_issuances to authenticated;

-- HQ only has column-level UPDATE on email, so contact fixes go through this function.
create or replace function public.hq_update_delegate_contact(
  p_registration_id uuid, p_first_name text, p_surname text,
  p_email text, p_phone text, p_kingschat_username text
) returns void language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce(public.is_hq_admin(), false) then
    raise exception 'Only an HQ administrator can edit delegates' using errcode = '42501';
  end if;
  if btrim(coalesce(p_first_name, '')) = '' or btrim(coalesce(p_surname, '')) = '' then
    raise exception 'First name and surname are required' using errcode = '22023';
  end if;
  update public.registrations set
    first_name = btrim(p_first_name),
    surname = btrim(p_surname),
    email = nullif(lower(btrim(p_email)), ''),
    phone = nullif(btrim(p_phone), ''),
    kingschat_username = nullif(btrim(p_kingschat_username), ''),
    updated_at = now()
  where id = p_registration_id;
  if not found then raise exception 'Delegate not found' using errcode = '22023'; end if;
end;
$$;
revoke all on function public.hq_update_delegate_contact(uuid, text, text, text, text, text) from public, anon;
grant execute on function public.hq_update_delegate_contact(uuid, text, text, text, text, text) to authenticated;
