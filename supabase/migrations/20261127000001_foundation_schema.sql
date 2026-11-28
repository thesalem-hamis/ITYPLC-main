-- ITYPLC 2027 - Phase 1: foundation schema (zones, profiles, registrations, audit_logs)
-- Authorization lives in RLS. Nothing here trusts browser-supplied zone IDs for staff access.

------------------------------------------------------------------------------
-- Enums
------------------------------------------------------------------------------
create type public.app_role as enum ('hq_admin', 'zone_staff');
create type public.registration_source as enum ('online', 'bulk_upload');
create type public.payment_status as enum ('unpaid', 'paid');

------------------------------------------------------------------------------
-- zones
------------------------------------------------------------------------------
create table public.zones (
  id         smallint generated always as identity primary key,
  name       text not null,
  created_at timestamptz not null default now(),
  constraint zones_name_trimmed check (name = btrim(name) and length(name) > 0),
  constraint zones_name_not_reserved check (upper(name) not in ('NEW ZONE', 'OTHER'))
);
create unique index zones_name_unique_ci on public.zones (upper(name));

------------------------------------------------------------------------------
-- profiles (one row per staff/HQ auth user; created by HQ provisioning only)
------------------------------------------------------------------------------
create table public.profiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  full_name  text not null,
  role       public.app_role not null,
  zone_id    smallint references public.zones (id),
  created_at timestamptz not null default now(),
  constraint profiles_zone_matches_role check (
    (role = 'hq_admin' and zone_id is null)
    or (role = 'zone_staff' and zone_id is not null)
  )
);
create index profiles_zone_id_idx on public.profiles (zone_id);

-- Role and zone are immutable once assigned (re-provision instead of re-assigning).
create function public.profiles_block_identity_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.id is distinct from old.id
     or new.role is distinct from old.role
     or new.zone_id is distinct from old.zone_id then
    raise exception 'profiles.id, role and zone_id are immutable';
  end if;
  return new;
end;
$$;
create trigger profiles_block_identity_change
  before update on public.profiles
  for each row execute function public.profiles_block_identity_change();

------------------------------------------------------------------------------
-- Authorization helpers (security definer so policies can read profiles safely)
------------------------------------------------------------------------------
create function public.auth_role()
returns public.app_role
language sql stable security definer
set search_path = ''
as $$ select role from public.profiles where id = auth.uid() $$;

create function public.auth_zone_id()
returns smallint
language sql stable security definer
set search_path = ''
as $$ select zone_id from public.profiles where id = auth.uid() $$;

create function public.is_hq()
returns boolean
language sql stable security definer
set search_path = ''
as $$ select coalesce((select role = 'hq_admin' from public.profiles where id = auth.uid()), false) $$;

revoke all on function public.auth_role(), public.auth_zone_id(), public.is_hq() from public, anon;
grant execute on function public.auth_role(), public.auth_zone_id(), public.is_hq() to authenticated;

------------------------------------------------------------------------------
-- registrations
-- Online registrations require the full field set. Bulk-upload rows legitimately
-- lack contact/guardian fields (the zone CSV template excludes them), so those
-- columns are nullable and enforced only for source = 'online'.
------------------------------------------------------------------------------
create table public.registrations (
  id                    uuid primary key default gen_random_uuid(),
  first_name            text not null,
  surname               text not null,
  kingschat_username    text not null,
  designation           text not null,
  title                 text not null,
  age_range             text not null,
  zone_id               smallint not null references public.zones (id),
  source                public.registration_source not null,
  payment_status        public.payment_status not null default 'unpaid',

  email                 text,
  phone                 text,
  country               text,
  church_branch         text,
  workshop_interests    text[],
  guardian_email        text,
  guardian_phone        text,
  consent_acknowledged  boolean,

  created_by            uuid references auth.users (id) on delete set null,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),

  constraint registrations_designation_valid check (
    designation in ('Bro', 'Sis', 'Pastor', 'Teens Coordinator', 'Youth Pastor', 'Tevoo Club Leader')),
  constraint registrations_title_valid check (title in ('Bro', 'Sis')),
  constraint registrations_age_range_valid check (age_range in ('13–18', '19–25', '26–35')),
  constraint registrations_names_not_blank check (btrim(first_name) <> '' and btrim(surname) <> ''),
  constraint registrations_kingschat_valid check (kingschat_username <> '' and kingschat_username !~ '^@'),
  constraint registrations_online_complete check (
    source <> 'online' or (
      email is not null and phone is not null and country is not null
      and church_branch is not null
      and workshop_interests is not null and cardinality(workshop_interests) > 0
      and guardian_email is not null and guardian_phone is not null
      and consent_acknowledged is true
    )
  )
);
create index registrations_zone_id_idx on public.registrations (zone_id);
create index registrations_payment_status_idx on public.registrations (payment_status);
create index registrations_source_idx on public.registrations (source);
-- Potential-duplicate lookup (Name + Surname). Deliberately NOT unique: different people share names.
create index registrations_name_match_idx
  on public.registrations (zone_id, lower(first_name), lower(surname));

-- Normalise input and protect system-controlled columns.
create function public.registrations_normalize()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.first_name := btrim(new.first_name);
  new.surname := btrim(new.surname);
  new.kingschat_username := regexp_replace(btrim(new.kingschat_username), '^@+', '');
  new.updated_at := now();
  if tg_op = 'UPDATE' then
    new.id := old.id;
    new.zone_id := old.zone_id;
    new.source := old.source;
    new.created_by := old.created_by;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;
create trigger registrations_normalize
  before insert or update on public.registrations
  for each row execute function public.registrations_normalize();

------------------------------------------------------------------------------
-- audit_logs (append-only)
------------------------------------------------------------------------------
create table public.audit_logs (
  id          bigint generated always as identity primary key,
  actor_id    uuid,
  action      text not null,
  entity_type text not null,
  entity_id   uuid,
  zone_id     smallint references public.zones (id),
  metadata    jsonb not null default '{}'::jsonb,
  created_at  timestamptz not null default now()
);
create index audit_logs_zone_id_idx on public.audit_logs (zone_id);
create index audit_logs_entity_idx on public.audit_logs (entity_type, entity_id);

create function public.audit_logs_block_mutation()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  raise exception 'audit_logs is append-only';
end;
$$;
create trigger audit_logs_no_update_delete
  before update or delete on public.audit_logs
  for each row execute function public.audit_logs_block_mutation();
create trigger audit_logs_no_truncate
  before truncate on public.audit_logs
  for each statement execute function public.audit_logs_block_mutation();

-- Registration audit trail: creation and payment-status changes.
create function public.registrations_audit()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, zone_id, metadata)
    values (auth.uid(), 'registration.created', 'registration', new.id, new.zone_id,
            jsonb_build_object('source', new.source, 'payment_status', new.payment_status));
  elsif new.payment_status is distinct from old.payment_status then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, zone_id, metadata)
    values (auth.uid(), 'payment.status_changed', 'registration', new.id, new.zone_id,
            jsonb_build_object('from', old.payment_status, 'to', new.payment_status, 'source', 'manual'));
  end if;
  return new;
end;
$$;
create trigger registrations_audit
  after insert or update on public.registrations
  for each row execute function public.registrations_audit();

------------------------------------------------------------------------------
-- Privileges: start from nothing, grant only what is needed.
------------------------------------------------------------------------------
revoke all on public.zones, public.profiles, public.registrations, public.audit_logs from anon, authenticated;

grant select on public.zones to anon, authenticated;
grant select on public.profiles to authenticated;
grant select on public.audit_logs to authenticated;
grant insert on public.registrations to anon;
grant select, insert on public.registrations to authenticated;
-- zone_id, source, created_by, created_at are never client-updatable.
grant update (first_name, surname, kingschat_username, designation, title, age_range, payment_status,
              email, phone, country, church_branch, workshop_interests,
              guardian_email, guardian_phone, consent_acknowledged)
  on public.registrations to authenticated;

------------------------------------------------------------------------------
-- Row Level Security
------------------------------------------------------------------------------
alter table public.zones enable row level security;
alter table public.profiles enable row level security;
alter table public.registrations enable row level security;
alter table public.audit_logs enable row level security;

-- zones: public read-only reference data.
create policy zones_select_all on public.zones
  for select to anon, authenticated using (true);

-- profiles: own row, or everything for HQ. No client writes (HQ provisions via service role in Phase 4).
create policy profiles_select_own on public.profiles
  for select to authenticated using (id = auth.uid());
create policy profiles_select_hq on public.profiles
  for select to authenticated using (public.is_hq());

-- registrations: public online sign-up (insert only, never readable by the public).
create policy registrations_insert_public on public.registrations
  for insert to anon
  with check (source = 'online' and payment_status = 'unpaid' and created_by is null);

-- registrations: zone staff are confined to the zone on their own profile.
create policy registrations_select_zone on public.registrations
  for select to authenticated
  using (public.auth_role() = 'zone_staff' and zone_id = public.auth_zone_id());
create policy registrations_insert_zone on public.registrations
  for insert to authenticated
  with check (public.auth_role() = 'zone_staff' and zone_id = public.auth_zone_id() and created_by = auth.uid());
create policy registrations_update_zone on public.registrations
  for update to authenticated
  using (public.auth_role() = 'zone_staff' and zone_id = public.auth_zone_id())
  with check (public.auth_role() = 'zone_staff' and zone_id = public.auth_zone_id());

-- registrations: HQ global read and update. (No delete policy for anyone.)
create policy registrations_select_hq on public.registrations
  for select to authenticated using (public.is_hq());
create policy registrations_update_hq on public.registrations
  for update to authenticated using (public.is_hq()) with check (public.is_hq());

-- audit_logs: read-only to clients; rows are written only by security-definer triggers.
create policy audit_logs_select_hq on public.audit_logs
  for select to authenticated using (public.is_hq());
create policy audit_logs_select_zone on public.audit_logs
  for select to authenticated
  using (public.auth_role() = 'zone_staff' and zone_id = public.auth_zone_id());
