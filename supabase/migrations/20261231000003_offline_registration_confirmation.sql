-- Offline (no KingsChat / no email) registration and 12-hour attendance confirmation.
-- Safe to run again if you already ran the earlier version of this file.
begin;

alter table public.registrations
  add column if not exists is_offline boolean not null default false;

-- Public registrations still need email + phone, except offline ones (phone only).
alter table public.registrations
  drop constraint if exists registrations_public_contact_check;
alter table public.registrations
  add constraint registrations_public_contact_check check (
    registration_source <> 'public'
    or (phone is not null and (email is not null or is_offline))
  );

-- The same name on the same phone number can only register offline once.
create unique index if not exists registrations_offline_identity_unique
  on public.registrations (
    lower(trim(first_name)),
    lower(trim(surname)),
    (regexp_replace(phone, '\D', '', 'g'))
  )
  where is_offline;

-- One row per confirmation, kept as the attendance history.
create table if not exists public.offline_confirmations (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete cascade,
  confirmed_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '12 hours'
);
-- The earlier version recorded a team member's name; it is no longer collected.
alter table public.offline_confirmations drop column if exists confirmed_by;
create index if not exists offline_confirmations_lookup
  on public.offline_confirmations (registration_id, expires_at desc);

-- No policies: only the Edge Function (service role) may read or write.
alter table public.offline_confirmations enable row level security;
revoke all on public.offline_confirmations from anon, authenticated;
grant select, insert on public.offline_confirmations to service_role;

drop function if exists public.search_offline_delegates(text, uuid);
drop function if exists public.confirm_offline_delegate(uuid, text);

-- A delegate without KingsChat is shown only when name, phone AND zone all match.
create or replace function public.find_offline_delegate(p_name text, p_phone text, p_zone_id uuid)
returns table (
  id uuid, title text, first_name text, surname text, designation text,
  zone_name text, paid boolean, expires_at timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  with q as (
    select
      regexp_split_to_array(lower(trim(p_name)), '\s+') as words,
      ltrim(regexp_replace(p_phone, '\D', '', 'g'), '0') as digits
  )
  select r.id, r.title::text, r.first_name::text, r.surname::text, r.designation::text,
         z.name::text, coalesce(r.payment_status::text = 'paid', false),
         (select max(c.expires_at) from public.offline_confirmations c
           where c.registration_id = r.id and c.expires_at > now())
  from public.registrations r
  join public.zones z on z.id = r.zone_id
  cross join q
  cross join lateral (
    select ltrim(regexp_replace(coalesce(r.phone, ''), '\D', '', 'g'), '0') as digits
  ) p
  where r.zone_id = p_zone_id
    and nullif(trim(r.kingschat_username), '') is null
    and r.registration_status::text = 'registered'
    -- at least two names, each a whole word of the registered name, in any order
    and cardinality(q.words) >= 2
    and q.words <@ regexp_split_to_array(lower(trim(r.first_name || ' ' || r.surname)), '\s+')
    -- "0803..." and "+234803..." are the same number
    and length(q.digits) >= 7
    and (
      p.digits = q.digits
      -- a partial tail such as the last 7 digits is not enough
      or (least(length(p.digits), length(q.digits)) >= 8
          and (p.digits like '%' || q.digits or q.digits like '%' || p.digits))
    )
  order by r.surname, r.first_name
  limit 5;
$$;

-- Confirms a paid delegate. A still-valid confirmation is returned unchanged.
create or replace function public.confirm_offline_delegate(p_registration_id uuid)
returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment text;
  v_expires timestamptz;
begin
  -- Row lock so two taps cannot create two confirmations at once.
  select r.payment_status::text into v_payment
  from public.registrations r
  where r.id = p_registration_id
    and r.registration_status::text = 'registered'
    and nullif(trim(r.kingschat_username), '') is null
  for update;

  if not found then
    raise exception 'DELEGATE_NOT_FOUND';
  end if;
  if v_payment is distinct from 'paid' then
    raise exception 'NOT_PAID';
  end if;

  select max(c.expires_at) into v_expires
  from public.offline_confirmations c
  where c.registration_id = p_registration_id and c.expires_at > now();

  if v_expires is null then
    insert into public.offline_confirmations (registration_id)
    values (p_registration_id)
    returning expires_at into v_expires;
  end if;

  return v_expires;
end;
$$;

revoke all on function public.find_offline_delegate(text, text, uuid) from public, anon, authenticated;
revoke all on function public.confirm_offline_delegate(uuid) from public, anon, authenticated;
grant execute on function public.find_offline_delegate(text, text, uuid) to service_role;
grant execute on function public.confirm_offline_delegate(uuid) to service_role;

commit;
