
begin;

-- ============================================================
-- ITYPLC 2027 — CONSOLIDATED DATABASE SCHEMA
-- Fresh Supabase installation
-- Migrations consolidated: 0001–0012
-- PostgreSQL / Supabase
-- ============================================================

create extension if not exists pgcrypto;

create schema if not exists private;

-- ============================================================
-- 1. ZONE ID SEQUENCE
-- Existing zones use ITY-Z001 through ITY-Z106.
-- New zones start at ITY-Z107.
-- ============================================================

create sequence if not exists public.zone_id_code_seq
  start with 107
  increment by 1
  minvalue 107
  maxvalue 999
  no cycle;

-- ============================================================
-- 2. CORE TABLES
-- ============================================================

create table public.zones (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  slug text not null unique,
  is_active boolean not null default true,
  zone_id_code text unique,
  is_activated boolean not null default false,
  activation_token text unique,
  activated_at timestamptz,
  admin_email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint zones_zone_id_code_format
    check (
      zone_id_code is null
      or zone_id_code ~ '^ITY-Z[0-9]{3}$'
    )
);

comment on table public.zones is
  'Official ITYPLC conference zones. Official names must be preserved.';

comment on column public.zones.zone_id_code is
  'Permanent human-readable Zone ID, e.g. ITY-Z001.';

comment on column public.zones.admin_email is
  'Private email address of the assigned Zone Admin.';

create table public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null check (role in ('hq_admin', 'zone_admin')),
  zone_id uuid references public.zones(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  constraint user_profiles_role_zone_check check (
    (role = 'hq_admin' and zone_id is null)
    or
    (role = 'zone_admin' and zone_id is not null)
  )
);

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  first_name text not null,
  surname text not null,
  kingschat_username text,
  designation text,
  title text,
  age_group text,
  zone_id uuid not null references public.zones(id) on delete restrict,
  registration_status text not null default 'registered'
    check (registration_status in ('registered', 'cancelled', 'pending')),
  payment_status text not null default 'unpaid'
    check (payment_status in ('unpaid', 'paid', 'refunded')),
  registration_source text not null
    check (registration_source in ('public', 'zone_bulk_upload')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references auth.users(id) on delete set null,
  action text not null,
  entity_type text not null,
  entity_id uuid not null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

-- ============================================================
-- 3. IMPORT TRACKING
-- ============================================================

create table public.import_batches (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.zones(id) on delete restrict,
  actor_id uuid references auth.users(id) on delete set null,
  source text not null check (source in ('csv_upload')),
  file_name text not null,
  status text not null default 'pending'
    check (status in ('pending', 'completed', 'failed')),
  total_rows integer not null default 0,
  valid_rows integer not null default 0,
  error_rows integer not null default 0,
  imported_rows integer not null default 0,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.import_rows (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.import_batches(id) on delete cascade,
  row_number integer not null,
  first_name text,
  surname text,
  kingschat_username text,
  designation text,
  title text,
  age_group text,
  zone_id uuid,
  payment_status text,
  registration_source text not null default 'zone_bulk_upload',
  status text not null default 'valid'
    check (status in ('valid', 'error', 'imported')),
  error_message text,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 4. GUARDIAN CONSENT
-- ============================================================

create table public.guardians (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete cascade,
  first_name text not null,
  surname text not null,
  email text not null,
  phone text,
  relationship text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.guardian_consent_templates (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid references public.zones(id) on delete set null,
  title text not null,
  description text not null,
  is_required boolean not null default true,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.guardian_responses (
  id uuid primary key default gen_random_uuid(),
  guardian_id uuid not null references public.guardians(id) on delete cascade,
  consent_template_id uuid not null references public.guardian_consent_templates(id) on delete restrict,
  response text not null default 'pending'
    check (response in ('pending', 'granted', 'denied')),
  responded_at timestamptz,
  response_token uuid unique,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

comment on column public.guardian_responses.response_token is
  'Single-use public consent response token. Never expose the full response table publicly.';

-- ============================================================
-- 5. IMPORT TEMPLATES AND EXPORT TRACKING
-- ============================================================

create table public.import_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  headers jsonb not null default '[]',
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.export_batches (
  id uuid primary key default gen_random_uuid(),
  export_type text not null
    check (export_type in ('kingspass', 'registrations')),
  zone_id uuid references public.zones(id) on delete set null,
  actor_id uuid references auth.users(id) on delete set null,
  status text not null default 'pending'
    check (status in ('pending', 'completed', 'failed')),
  total_rows integer not null default 0,
  exported_rows integer not null default 0,
  file_name text,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create table public.export_rows (
  id uuid primary key default gen_random_uuid(),
  batch_id uuid not null references public.export_batches(id) on delete cascade,
  row_number integer not null,
  first_name text,
  surname text,
  kingschat_username text,
  designation text,
  title text,
  age_group text,
  zone_id uuid,
  payment_status text,
  registration_source text,
  exported_at timestamptz not null default now()
);

-- ============================================================
-- 6. NOTIFICATIONS
-- ============================================================

create table public.notification_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  channel text not null
    check (channel in ('email', 'sms', 'kingschat')),
  subject text,
  body text not null,
  is_active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  template_id uuid references public.notification_templates(id) on delete set null,
  recipient_type text not null
    check (recipient_type in ('participant', 'guardian', 'admin')),
  recipient_id text not null,
  recipient_email text,
  recipient_phone text,
  status text not null default 'pending'
    check (status in ('pending', 'sent', 'failed', 'cancelled')),
  retry_count integer not null default 0,
  max_retries integer not null default 3,
  last_error text,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.notification_logs (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references public.notifications(id) on delete cascade,
  attempt_number integer not null,
  status text not null check (status in ('sent', 'failed')),
  error_message text,
  created_at timestamptz not null default now()
);

-- ============================================================
-- 7. ZONE ACTIVATION AUTHORIZATIONS
-- Activation codes are stored as SHA-256 hashes.
-- The raw code is returned only once by the issue function.
-- ============================================================

create table public.zone_activation_codes (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.zones(id) on delete cascade,
  auth_user_id uuid references auth.users(id) on delete cascade,
  email text not null,
  code_hash text not null unique,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now(),

  constraint zone_activation_codes_email_check
    check (length(trim(email)) > 3)
);

comment on table public.zone_activation_codes is
  'Single-use, expiring authorizations for first-time Zone Admin activation.';

-- ============================================================
-- 8. INDEXES
-- ============================================================

create index idx_registrations_zone_id
  on public.registrations(zone_id);

create index idx_registrations_payment_status
  on public.registrations(payment_status);

create index idx_registrations_registration_status
  on public.registrations(registration_status);

create index idx_user_profiles_zone_id
  on public.user_profiles(zone_id);

create index idx_user_profiles_role
  on public.user_profiles(role);

create unique index idx_user_profiles_one_zone_admin_per_zone
  on public.user_profiles(zone_id)
  where role = 'zone_admin' and zone_id is not null;

create index idx_audit_logs_actor_id
  on public.audit_logs(actor_id);

create index idx_audit_logs_created_at
  on public.audit_logs(created_at);

create index idx_import_batches_zone_id
  on public.import_batches(zone_id);

create index idx_import_batches_actor_id
  on public.import_batches(actor_id);

create index idx_import_batches_status
  on public.import_batches(status);

create index idx_import_batches_created_at
  on public.import_batches(created_at);

create index idx_import_rows_batch_id
  on public.import_rows(batch_id);

create index idx_import_rows_status
  on public.import_rows(status);

create index idx_guardians_registration_id
  on public.guardians(registration_id);

create index idx_guardians_email
  on public.guardians(email);

create index idx_guardian_consent_templates_zone_id
  on public.guardian_consent_templates(zone_id);

create index idx_guardian_consent_templates_active
  on public.guardian_consent_templates(is_active);

create index idx_guardian_responses_guardian_id
  on public.guardian_responses(guardian_id);

create index idx_guardian_responses_template_id
  on public.guardian_responses(consent_template_id);

create index idx_guardian_responses_response
  on public.guardian_responses(response);

create index idx_guardian_responses_response_token
  on public.guardian_responses(response_token);

create index idx_import_templates_active
  on public.import_templates(is_active);

create index idx_import_templates_created_by
  on public.import_templates(created_by);

create index idx_export_batches_export_type
  on public.export_batches(export_type);

create index idx_export_batches_zone_id
  on public.export_batches(zone_id);

create index idx_export_batches_actor_id
  on public.export_batches(actor_id);

create index idx_export_batches_status
  on public.export_batches(status);

create index idx_export_batches_created_at
  on public.export_batches(created_at);

create index idx_export_rows_batch_id
  on public.export_rows(batch_id);

create index idx_notification_templates_channel
  on public.notification_templates(channel);

create index idx_notification_templates_active
  on public.notification_templates(is_active);

create index idx_notifications_status
  on public.notifications(status);

create index idx_notifications_recipient
  on public.notifications(recipient_type, recipient_id);

create index idx_notifications_retry
  on public.notifications(status, retry_count);

create index idx_notification_logs_notification_id
  on public.notification_logs(notification_id);

create index idx_zone_activation_codes_zone_id
  on public.zone_activation_codes(zone_id);

create index idx_zone_activation_codes_auth_user_id
  on public.zone_activation_codes(auth_user_id);

create index idx_zone_activation_codes_email
  on public.zone_activation_codes(email);

-- ============================================================
-- 9. UPDATED_AT TRIGGER
-- ============================================================

create or replace function public.update_updated_at_column()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger zones_updated_at
  before update on public.zones
  for each row execute function public.update_updated_at_column();

create trigger user_profiles_updated_at
  before update on public.user_profiles
  for each row execute function public.update_updated_at_column();

create trigger registrations_updated_at
  before update on public.registrations
  for each row execute function public.update_updated_at_column();

create trigger guardians_updated_at
  before update on public.guardians
  for each row execute function public.update_updated_at_column();

create trigger guardian_consent_templates_updated_at
  before update on public.guardian_consent_templates
  for each row execute function public.update_updated_at_column();

create trigger guardian_responses_updated_at
  before update on public.guardian_responses
  for each row execute function public.update_updated_at_column();

create trigger import_templates_updated_at
  before update on public.import_templates
  for each row execute function public.update_updated_at_column();

create trigger notification_templates_updated_at
  before update on public.notification_templates
  for each row execute function public.update_updated_at_column();

create trigger notifications_updated_at
  before update on public.notifications
  for each row execute function public.update_updated_at_column();

-- ============================================================
-- 10. AUTOMATIC ZONE ID GENERATION
-- Uses a sequence to avoid duplicate IDs during concurrent inserts.
-- ============================================================

create or replace function public.assign_zone_id_code()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
  next_num bigint;
begin
  if new.zone_id_code is null then
    next_num := nextval('public.zone_id_code_seq');

    new.zone_id_code :=
      'ITY-Z' || lpad(next_num::text, 3, '0');
  end if;

  return new;
end;
$$;

create trigger zones_assign_zone_id_code
  before insert on public.zones
  for each row
  execute function public.assign_zone_id_code();

-- ============================================================
-- 11. SEED OFFICIAL ZONES
-- Names and slugs preserved from the supplied migrations.
-- ============================================================

insert into public.zones (name, slug, is_active, zone_id_code)
values
('ABA ZONE', 'aba-zone', true, 'ITY-Z001'),
('ABAKALIKI ZONE', 'abakaliki-zone', true, 'ITY-Z002'),
('ABUJA ZONE 1', 'abuja-zone-1', true, 'ITY-Z003'),
('ABUJA ZONE 2', 'abuja-zone-2', true, 'ITY-Z004'),
('ACCRA GHANA ZONE', 'accra-ghana-zone', true, 'ITY-Z005'),
('AMSTERDAM DSP', 'amsterdam-dsp', true, 'ITY-Z006'),
('AUSTRALIA REGION', 'australia-region', true, 'ITY-Z007'),
('BARKING DSP', 'barking-dsp', true, 'ITY-Z008'),
('BENIN ZONE 1', 'benin-zone-1', true, 'ITY-Z009'),
('BENIN ZONE 2', 'benin-zone-2', true, 'ITY-Z010'),
('CAPE TOWN ZONE 1', 'cape-town-zone-1', true, 'ITY-Z011'),
('CAPE TOWN ZONE 2', 'cape-town-zone-2', true, 'ITY-Z012'),
('CE CONVENTION GROUND PH DSP', 'ce-convention-ground-ph-dsp', true, 'ITY-Z013'),
('CHAD ZONE', 'chad-zone', true, 'ITY-Z014'),
('DALLAS ZONE USA REGION 2', 'dallas-zone-usa-region-2', true, 'ITY-Z015'),
('DURBAN ZONE', 'durban-zone', true, 'ITY-Z016'),
('EASTERN EUROPE REGION', 'eastern-europe-region', true, 'ITY-Z017'),
('EDO NORTH AND CENTRAL ZONE', 'edo-north-and-central-zone', true, 'ITY-Z018'),
('ECA ZONE 1', 'eca-zone-1', true, 'ITY-Z019'),
('ECA ZONE 2', 'eca-zone-2', true, 'ITY-Z020'),
('ECA ZONE 3', 'eca-zone-3', true, 'ITY-Z021'),
('ECA ZONE 4', 'eca-zone-4', true, 'ITY-Z022'),
('ECA ZONE 5', 'eca-zone-5', true, 'ITY-Z023'),
('ECA ZONE 6', 'eca-zone-6', true, 'ITY-Z024'),
('ECA ZONE 8', 'eca-zone-8', true, 'ITY-Z025'),
('HAWAII ZONE', 'hawaii-zone', true, 'ITY-Z026'),
('IBADAN ZONE 1', 'ibadan-zone-1', true, 'ITY-Z027'),
('IBADAN ZONE 2', 'ibadan-zone-2', true, 'ITY-Z028'),
('INDIA ZONE 1', 'india-zone-1', true, 'ITY-Z029'),
('INDIA ZONE 2', 'india-zone-2', true, 'ITY-Z030'),
('IRELAND SUB ZONE', 'ireland-sub-zone', true, 'ITY-Z031'),
('KENYA ZONE', 'kenya-zone', true, 'ITY-Z032'),
('KENYA SUB ZONE A', 'kenya-sub-zone-a', true, 'ITY-Z033'),
('KENYA SUB ZONE B', 'kenya-sub-zone-b', true, 'ITY-Z034'),
('KENYA SUB ZONE C', 'kenya-sub-zone-c', true, 'ITY-Z035'),
('KENYA SUB ZONE D', 'kenya-sub-zone-d', true, 'ITY-Z036'),
('KENYA SUB ZONE E', 'kenya-sub-zone-e', true, 'ITY-Z037'),
('LAGOS SUB ZONE A', 'lagos-sub-zone-a', true, 'ITY-Z038'),
('LAGOS SUB ZONE B', 'lagos-sub-zone-b', true, 'ITY-Z039'),
('LAGOS SUB ZONE C', 'lagos-sub-zone-c', true, 'ITY-Z040'),
('LAGOS SUB ZONE D', 'lagos-sub-zone-d', true, 'ITY-Z041'),
('LAGOS VIRTUAL ZONE', 'lagos-virtual-zone', true, 'ITY-Z042'),
('LAGOS ZONE 1', 'lagos-zone-1', true, 'ITY-Z043'),
('LAGOS ZONE 2', 'lagos-zone-2', true, 'ITY-Z044'),
('LAGOS ZONE 3', 'lagos-zone-3', true, 'ITY-Z045'),
('LAGOS ZONE 4', 'lagos-zone-4', true, 'ITY-Z046'),
('LAGOS ZONE 5', 'lagos-zone-5', true, 'ITY-Z047'),
('LAGOS ZONE 6', 'lagos-zone-6', true, 'ITY-Z048'),
('LOVEWORLD CHURCH ZONE', 'loveworld-church-zone', true, 'ITY-Z049'),
('MIDDLE EAST & SOUTH ASIA REGION', 'middle-east-and-south-asia-region', true, 'ITY-Z050'),
('MIDWEST ZONE', 'midwest-zone', true, 'ITY-Z051'),
('MINISTRY CENTRE ABEOKUTA', 'ministry-centre-abeokuta', true, 'ITY-Z052'),
('MINISTRY CENTRE ABUJA', 'ministry-centre-abuja', true, 'ITY-Z053'),
('MINISTRY CENTRE WARRI', 'ministry-centre-warri', true, 'ITY-Z054'),
('MINISTRY CENTRE CALABAR', 'ministry-centre-calabar', true, 'ITY-Z055'),
('MINISTRY CENTRE IBADAN', 'ministry-centre-ibadan', true, 'ITY-Z056'),
('NORTH CENTRAL ZONE 1', 'north-central-zone-1', true, 'ITY-Z057'),
('NORTH CENTRAL ZONE 2', 'north-central-zone-2', true, 'ITY-Z058'),
('NORTH EAST ZONE 1', 'north-east-zone-1', true, 'ITY-Z059'),
('NORTH WEST ZONE 1', 'north-west-zone-1', true, 'ITY-Z060'),
('NORTH WEST ZONE 2', 'north-west-zone-2', true, 'ITY-Z061'),
('ONITSHA ZONE 1', 'onitsha-zone-1', true, 'ITY-Z062'),
('ONITSHA ZONE 2', 'onitsha-zone-2', true, 'ITY-Z063'),
('OTTAWA ZONE', 'ottawa-zone', true, 'ITY-Z064'),
('PORT HARCOURT ZONE 1', 'port-harcourt-zone-1', true, 'ITY-Z065'),
('PORT HARCOURT ZONE 2', 'port-harcourt-zone-2', true, 'ITY-Z066'),
('PORT HARCOURT ZONE 3', 'port-harcourt-zone-3', true, 'ITY-Z067'),
('QUEBEC ZONE', 'quebec-zone', true, 'ITY-Z068'),
('SA ZONE 1', 'sa-zone-1', true, 'ITY-Z069'),
('SA ZONE 2', 'sa-zone-2', true, 'ITY-Z070'),
('SA ZONE 3', 'sa-zone-3', true, 'ITY-Z071'),
('SA ZONE 5', 'sa-zone-5', true, 'ITY-Z072'),
('SOUTH AMERICA REGION', 'south-america-region', true, 'ITY-Z073'),
('SOUTH EAST ZONE 1', 'south-east-zone-1', true, 'ITY-Z074'),
('SOUTH EAST ZONE 3', 'south-east-zone-3', true, 'ITY-Z075'),
('SOUTH SOUTH ZONE 1', 'south-south-zone-1', true, 'ITY-Z076'),
('SOUTH SOUTH ZONE 2', 'south-south-zone-2', true, 'ITY-Z077'),
('SOUTH SOUTH ZONE 3', 'south-south-zone-3', true, 'ITY-Z078'),
('SOUTH SOUTH ZONE 4', 'south-south-zone-4', true, 'ITY-Z079'),
('SOUTH WEST ZONE 1', 'south-west-zone-1', true, 'ITY-Z080'),
('SOUTH WEST ZONE 2', 'south-west-zone-2', true, 'ITY-Z081'),
('SOUTH WEST ZONE 3', 'south-west-zone-3', true, 'ITY-Z082'),
('SOUTH WEST ZONE 4', 'south-west-zone-4', true, 'ITY-Z083'),
('SOUTH WEST ZONE 5', 'south-west-zone-5', true, 'ITY-Z084'),
('TANZANIA ZONE', 'tanzania-zone', true, 'ITY-Z085'),
('TEXAS ZONE 1 USA REGION 3', 'texas-zone-1-usa-region-3', true, 'ITY-Z086'),
('TORONTO ZONE', 'toronto-zone', true, 'ITY-Z087'),
('UK ZONE 1 DSP', 'uk-zone-1-dsp', true, 'ITY-Z088'),
('UK ZONE 1 REGION 2', 'uk-zone-1-region-2', true, 'ITY-Z089'),
('UK ZONE 2 DSP', 'uk-zone-2-dsp', true, 'ITY-Z090'),
('UK ZONE 2 REGION 2', 'uk-zone-2-region-2', true, 'ITY-Z091'),
('UK ZONE 3 DSP', 'uk-zone-3-dsp', true, 'ITY-Z092'),
('UK ZONE 3 REGION 2', 'uk-zone-3-region-2', true, 'ITY-Z093'),
('UK ZONE 4 DSP', 'uk-zone-4-dsp', true, 'ITY-Z094'),
('UK ZONE 4 REGION 2', 'uk-zone-4-region-2', true, 'ITY-Z095'),
('USA REGION 2', 'usa-region-2', true, 'ITY-Z096'),
('USA ZONE 1 REGION 1', 'usa-zone-1-region-1', true, 'ITY-Z097'),
('USA ZONE 2 REGION 1', 'usa-zone-2-region-1', true, 'ITY-Z098'),
('WARRI DSC SUB ZONE', 'warri-dsc-sub-zone', true, 'ITY-Z099'),
('WEST CAMEROON ZONE', 'west-cameroon-zone', true, 'ITY-Z100'),
('WESTERN EUROPE ZONE 1', 'western-europe-zone-1', true, 'ITY-Z101'),
('WESTERN EUROPE ZONE 2', 'western-europe-zone-2', true, 'ITY-Z102'),
('WESTERN EUROPE ZONE 3', 'western-europe-zone-3', true, 'ITY-Z103'),
('WESTERN EUROPE ZONE 4', 'western-europe-zone-4', true, 'ITY-Z104'),
-- ('New Zone', 'new-zone', true, 'ITY-Z105'),
-- ('Other', 'other', true, 'ITY-Z106');

-- Continue new Zone IDs from 107.
select setval('public.zone_id_code_seq', 107, false);

-- ============================================================
-- 12. SECURITY HELPER FUNCTIONS
-- SECURITY DEFINER avoids recursive RLS lookups on user_profiles.
-- ============================================================

create or replace function public.current_app_role()
returns text
language sql
stable
security definer
set search_path = ''
as $$
  select up.role
  from public.user_profiles up
  where up.id = (select auth.uid())
  limit 1;
$$;

create or replace function public.current_app_zone_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select up.zone_id
  from public.user_profiles up
  where up.id = (select auth.uid())
  limit 1;
$$;

create or replace function public.is_hq_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_profiles up
    where up.id = (select auth.uid())
      and up.role = 'hq_admin'
  );
$$;

create or replace function public.is_zone_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.user_profiles up
    where up.id = (select auth.uid())
      and up.role = 'zone_admin'
      and up.zone_id is not null
  );
$$;

revoke all on function public.current_app_role() from public, anon;
revoke all on function public.current_app_zone_id() from public, anon;
revoke all on function public.is_hq_admin() from public, anon;
revoke all on function public.is_zone_admin() from public, anon;

grant execute on function public.current_app_role() to authenticated, service_role;
grant execute on function public.current_app_zone_id() to authenticated, service_role;
grant execute on function public.is_hq_admin() to authenticated, service_role;
grant execute on function public.is_zone_admin() to authenticated, service_role;

-- ============================================================
-- 13. USER PROFILE PROTECTION
-- Prevents users from changing their own role or zone.
-- ============================================================

create or replace function public.protect_user_profile_admin_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null
     and not public.is_hq_admin() then

    if tg_op = 'INSERT' then
      raise exception 'Administrative profiles can only be created by HQ administrators';
    end if;

    if new.role is distinct from old.role
       or new.zone_id is distinct from old.zone_id then
      raise exception 'You cannot change your administrative role or assigned zone';
    end if;
  end if;

  if new.role = 'hq_admin' and new.zone_id is not null then
    raise exception 'HQ administrators cannot be assigned to a zone';
  end if;

  if new.role = 'zone_admin' and new.zone_id is null then
    raise exception 'Zone administrators must have an assigned zone';
  end if;

  return new;
end;
$$;

create trigger protect_user_profile_admin_fields
  before insert or update on public.user_profiles
  for each row
  execute function public.protect_user_profile_admin_fields();

-- ============================================================
-- 14. ZONE ACTIVATION CODE ISSUANCE
-- HQ Admin creates an authorization for a specific email.
-- The raw activation code is returned once and is never stored.
-- ============================================================

create or replace function public.issue_zone_activation_code(
  p_zone_id uuid,
  p_email text,
  p_expires_at timestamptz
)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  generated_code text;
begin
  if not public.is_hq_admin() then
    raise exception 'Only HQ administrators can issue activation codes';
  end if;

  if p_email is null or length(trim(p_email)) < 5 then
    raise exception 'A valid administrator email is required';
  end if;

  if p_expires_at is null or p_expires_at <= now() then
    raise exception 'Activation expiry must be in the future';
  end if;

  perform 1
  from public.zones
  where id = p_zone_id
    and is_active = true
    and is_activated = false
  for update;

  if not found then
    raise exception 'Zone does not exist, is inactive, or is already activated';
  end if;

  -- Invalidate older unused authorizations for this zone.
  update public.zone_activation_codes
  set used_at = now()
  where zone_id = p_zone_id
    and used_at is null;

  generated_code := encode(gen_random_bytes(32), 'hex');

  insert into public.zone_activation_codes (
    zone_id,
    email,
    code_hash,
    expires_at
  )
  values (
    p_zone_id,
    lower(trim(p_email)),
    encode(digest(generated_code, 'sha256'), 'hex'),
    p_expires_at
  );

  return generated_code;
end;
$$;

revoke all on function public.issue_zone_activation_code(uuid, text, timestamptz)
  from public, anon;

grant execute on function public.issue_zone_activation_code(uuid, text, timestamptz)
  to authenticated;

-- ============================================================
-- 15. ATOMIC ZONE ADMIN ACTIVATION
-- Requires an authenticated Supabase Auth user whose email
-- matches the HQ-authorized email.
-- ============================================================

create or replace function public.activate_zone_admin(
  activation_code text
)
returns table (
  success boolean,
  zone_id uuid,
  error text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  caller_uid uuid := auth.uid();
  caller_email text;
  code_record record;
begin
  if caller_uid is null then
    return query
      select false, null::uuid, 'Authentication required'::text;
    return;
  end if;

  select lower(u.email)
  into caller_email
  from auth.users u
  where u.id = caller_uid;

  if caller_email is null then
    return query
      select false, null::uuid, 'Authenticated email not found'::text;
    return;
  end if;

  select *
  into code_record
  from public.zone_activation_codes zc
  where zc.code_hash =
    encode(digest(trim(activation_code), 'sha256'), 'hex')
    and zc.used_at is null
    and zc.expires_at > now()
  for update;

  if not found then
    return query
      select false, null::uuid, 'Invalid or expired activation code'::text;
    return;
  end if;

  if lower(code_record.email) <> caller_email then
    return query
      select false, null::uuid, 'This activation code is not authorized for this email'::text;
    return;
  end if;

  perform 1
  from public.zones z
  where z.id = code_record.zone_id
    and z.is_active = true
    and z.is_activated = false
  for update;

  if not found then
    return query
      select false, null::uuid, 'Zone is inactive or already activated'::text;
    return;
  end if;

  if code_record.auth_user_id is not null
     and code_record.auth_user_id <> caller_uid then
    return query
      select false, null::uuid, 'Activation code is assigned to another user'::text;
    return;
  end if;

  if exists (
    select 1
    from public.user_profiles up
    where up.zone_id = code_record.zone_id
      and up.role = 'zone_admin'
  ) then
    return query
      select false, null::uuid, 'Zone already has an administrator'::text;
    return;
  end if;

  if exists (
    select 1
    from public.user_profiles up
    where up.id = caller_uid
  ) then
    return query
      select false, null::uuid, 'This account already has an application profile'::text;
    return;
  end if;

  insert into public.user_profiles (
    id,
    role,
    zone_id
  )
  values (
    caller_uid,
    'zone_admin',
    code_record.zone_id
  );

  update public.zones
  set
    is_activated = true,
    activated_at = now(),
    admin_email = caller_email
  where id = code_record.zone_id;

  update public.zone_activation_codes
  set
    auth_user_id = caller_uid,
    used_at = now()
  where id = code_record.id;

  return query
    select true, code_record.zone_id, null::text;

exception
  when unique_violation then
    return query
      select false, null::uuid, 'This zone or user already has an administrator assignment'::text;
end;
$$;

revoke all on function public.activate_zone_admin(text) from public, anon;
grant execute on function public.activate_zone_admin(text) to authenticated;

-- ============================================================
-- 16. GUARDIAN CONSENT PUBLIC RPC
-- Public users can retrieve only the consent details for a
-- valid token. They cannot read the guardian_responses table.
-- ============================================================

create or replace function public.get_guardian_consent_request(
  p_token uuid
)
returns table (
  guardian_first_name text,
  participant_name text,
  consent_title text,
  consent_description text,
  response_status text
)
language sql
security definer
set search_path = ''
as $$
  select
    g.first_name,
    concat(r.first_name, ' ', r.surname),
    ct.title,
    ct.description,
    gr.response
  from public.guardian_responses gr
  join public.guardians g
    on g.id = gr.guardian_id
  join public.registrations r
    on r.id = g.registration_id
  join public.guardian_consent_templates ct
    on ct.id = gr.consent_template_id
  where gr.response_token = p_token
    and gr.response = 'pending'
    and ct.is_active = true
  limit 1;
$$;

create or replace function public.submit_guardian_consent_response(
  p_token uuid,
  p_response text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  affected integer;
begin
  if p_response not in ('granted', 'denied') then
    raise exception 'Response must be granted or denied';
  end if;

  update public.guardian_responses
  set
    response = p_response,
    responded_at = now(),
    response_token = null
  where response_token = p_token
    and response = 'pending'
    and exists (
      select 1
      from public.guardian_consent_templates ct
      where ct.id = guardian_responses.consent_template_id
        and ct.is_active = true
    );

  get diagnostics affected = row_count;

  return affected = 1;
end;
$$;

revoke all on function public.get_guardian_consent_request(uuid)
  from public;

revoke all on function public.submit_guardian_consent_response(uuid, text)
  from public;

grant execute on function public.get_guardian_consent_request(uuid)
  to anon, authenticated;

grant execute on function public.submit_guardian_consent_response(uuid, text)
  to anon, authenticated;

-- ============================================================
-- 17. ENABLE ROW LEVEL SECURITY
-- ============================================================

alter table public.zones enable row level security;
alter table public.user_profiles enable row level security;
alter table public.registrations enable row level security;
alter table public.audit_logs enable row level security;
alter table public.import_batches enable row level security;
alter table public.import_rows enable row level security;
alter table public.guardians enable row level security;
alter table public.guardian_consent_templates enable row level security;
alter table public.guardian_responses enable row level security;
alter table public.import_templates enable row level security;
alter table public.export_batches enable row level security;
alter table public.export_rows enable row level security;
alter table public.notification_templates enable row level security;
alter table public.notifications enable row level security;
alter table public.notification_logs enable row level security;
alter table public.zone_activation_codes enable row level security;

-- ============================================================
-- 18. ZONES POLICIES
-- ============================================================

create policy zones_public_read
  on public.zones
  for select
  to anon, authenticated
  using (true);

create policy zones_hq_manage
  on public.zones
  for all
  to authenticated
  using (public.is_hq_admin())
  with check (public.is_hq_admin());

create policy zones_zone_admin_read_own
  on public.zones
  for select
  to authenticated
  using (
    id = public.current_app_zone_id()
    and public.is_zone_admin()
  );

-- ============================================================
-- 19. USER PROFILE POLICIES
-- ============================================================

create policy profiles_read_own
  on public.user_profiles
  for select
  to authenticated
  using (id = auth.uid());

create policy profiles_hq_read_all
  on public.user_profiles
  for select
  to authenticated
  using (public.is_hq_admin());

create policy profiles_hq_manage
  on public.user_profiles
  for all
  to authenticated
  using (public.is_hq_admin())
  with check (public.is_hq_admin());

-- No self-update policy.
-- Profile role/zone changes are controlled by trusted operations.

-- ============================================================
-- 20. REGISTRATION POLICIES
-- ============================================================

create policy registrations_public_insert
  on public.registrations
  for insert
  to anon, authenticated
  with check (
    registration_status = 'registered'
    and payment_status = 'unpaid'
    and registration_source = 'public'
    and exists (
      select 1
      from public.zones z
      where z.id = zone_id
        and z.is_active = true
    )
  );

create policy registrations_hq_read
  on public.registrations
  for select
  to authenticated
  using (public.is_hq_admin());

create policy registrations_hq_manage
  on public.registrations
  for all
  to authenticated
  using (public.is_hq_admin())
  with check (public.is_hq_admin());

create policy registrations_zone_read
  on public.registrations
  for select
  to authenticated
  using (
    public.is_zone_admin()
    and zone_id = public.current_app_zone_id()
  );

-- ============================================================
-- 21. AUDIT LOG POLICIES
-- ============================================================

create policy audit_logs_actor_read
  on public.audit_logs
  for select
  to authenticated
  using (actor_id = auth.uid());

create policy audit_logs_hq_read
  on public.audit_logs
  for select
  to authenticated
  using (public.is_hq_admin());

create policy audit_logs_zone_read
  on public.audit_logs
  for select
  to authenticated
  using (
    public.is_zone_admin()
    and exists (
      select 1
      from public.registrations r
      where r.id = audit_logs.entity_id
        and audit_logs.entity_type = 'registration'
        and r.zone_id = public.current_app_zone_id()
    )
  );

-- ============================================================
-- 22. IMPORT BATCH POLICIES
-- ============================================================

create policy import_batches_zone_read
  on public.import_batches
  for select
  to authenticated
  using (
    public.is_zone_admin()
    and zone_id = public.current_app_zone_id()
  );

create policy import_batches_zone_insert
  on public.import_batches
  for insert
  to authenticated
  with check (
    public.is_zone_admin()
    and zone_id = public.current_app_zone_id()
    and actor_id = auth.uid()
  );

create policy import_batches_hq_read
  on public.import_batches
  for select
  to authenticated
  using (public.is_hq_admin());

create policy import_batches_hq_manage
  on public.import_batches
  for all
  to authenticated
  using (public.is_hq_admin())
  with check (public.is_hq_admin());

create policy import_rows_zone_read
  on public.import_rows
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.import_batches ib
      where ib.id = import_rows.batch_id
        and ib.zone_id = public.current_app_zone_id()
        and public.is_zone_admin()
    )
  );

create policy import_rows_hq_read
  on public.import_rows
  for select
  to authenticated
  using (public.is_hq_admin());

create policy import_rows_hq_manage
  on public.import_rows
  for all
  to authenticated
  using (public.is_hq_admin())
  with check (public.is_hq_admin());

-- ============================================================
-- 23. GUARDIAN POLICIES
-- ============================================================

create policy guardians_public_insert
  on public.guardians
  for insert
  to anon, authenticated
  with check (
    exists (
      select 1
      from public.registrations r
      where r.id = registration_id
        and r.registration_source = 'public'
        and r.registration_status = 'registered'
    )
  );

create policy guardians_zone_read
  on public.guardians
  for select
  to authenticated
  using (
    public.is_zone_admin()
    and exists (
      select 1
      from public.registrations r
      where r.id = guardians.registration_id
        and r.zone_id = public.current_app_zone_id()
    )
  );

create policy guardians_hq_read
  on public.guardians
  for select
  to authenticated
  using (public.is_hq_admin());

create policy guardians_hq_manage
  on public.guardians
  for all
  to authenticated
  using (public.is_hq_admin())
  with check (public.is_hq_admin());

-- ============================================================
-- 24. GUARDIAN CONSENT TEMPLATE POLICIES
-- ============================================================

create policy guardian_templates_public_read
  on public.guardian_consent_templates
  for select
  to anon, authenticated
  using (is_active = true);

create policy guardian_templates_hq_manage
  on public.guardian_consent_templates
  for all
  to authenticated
  using (public.is_hq_admin())
  with check (public.is_hq_admin());

-- ============================================================
-- 25. GUARDIAN RESPONSE POLICIES
-- No direct public access. Public response is through RPC only.
-- ============================================================

create policy guardian_responses_zone_read
  on public.guardian_responses
  for select
  to authenticated
  using (
    public.is_zone_admin()
    and exists (
      select 1
      from public.guardians g
      join public.registrations r
        on r.id = g.registration_id
      where g.id = guardian_responses.guardian_id
        and r.zone_id = public.current_app_zone_id()
    )
  );

create policy guardian_responses_hq_read
  on public.guardian_responses
  for select
  to authenticated
  using (public.is_hq_admin());

create policy guardian_responses_hq_manage
  on public.guardian_responses
  for all
  to authenticated
  using (public.is_hq_admin())
  with check (public.is_hq_admin());

-- ============================================================
-- 26. IMPORT TEMPLATE POLICIES
-- ============================================================

create policy import_templates_public_read
  on public.import_templates
  for select
  to anon, authenticated
  using (is_active = true);

create policy import_templates_hq_manage
  on public.import_templates
  for all
  to authenticated
  using (public.is_hq_admin())
  with check (public.is_hq_admin());

-- ============================================================
-- 27. EXPORT BATCH POLICIES
-- ============================================================

create policy export_batches_zone_read
  on public.export_batches
  for select
  to authenticated
  using (
    public.is_zone_admin()
    and zone_id = public.current_app_zone_id()
  );

create policy export_batches_zone_insert
  on public.export_batches
  for insert
  to authenticated
  with check (
    public.is_zone_admin()
    and zone_id = public.current_app_zone_id()
    and actor_id = auth.uid()
  );

create policy export_batches_hq_read
  on public.export_batches
  for select
  to authenticated
  using (public.is_hq_admin());

create policy export_batches_hq_manage
  on public.export_batches
  for all
  to authenticated
  using (public.is_hq_admin())
  with check (public.is_hq_admin());

create policy export_rows_zone_read
  on public.export_rows
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.export_batches eb
      where eb.id = export_rows.batch_id
        and eb.zone_id = public.current_app_zone_id()
        and public.is_zone_admin()
    )
  );

create policy export_rows_hq_read
  on public.export_rows
  for select
  to authenticated
  using (public.is_hq_admin());

create policy export_rows_hq_manage
  on public.export_rows
  for all
  to authenticated
  using (public.is_hq_admin())
  with check (public.is_hq_admin());

-- ============================================================
-- 28. NOTIFICATION TEMPLATE POLICIES
-- ============================================================

create policy notification_templates_public_read
  on public.notification_templates
  for select
  to anon, authenticated
  using (is_active = true);

create policy notification_templates_hq_manage
  on public.notification_templates
  for all
  to authenticated
  using (public.is_hq_admin())
  with check (public.is_hq_admin());

-- ============================================================
-- 29. NOTIFICATION POLICIES
-- UUID validation prevents malformed recipient_id values
-- from causing UUID-cast errors in RLS.
-- ============================================================

create policy notifications_hq_read
  on public.notifications
  for select
  to authenticated
  using (public.is_hq_admin());

create policy notifications_hq_manage
  on public.notifications
  for all
  to authenticated
  using (public.is_hq_admin())
  with check (public.is_hq_admin());

create policy notifications_zone_read
  on public.notifications
  for select
  to authenticated
  using (
    public.is_zone_admin()
    and recipient_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and (
      (
        recipient_type = 'participant'
        and exists (
          select 1
          from public.registrations r
          where r.id = recipient_id::uuid
            and r.zone_id = public.current_app_zone_id()
        )
      )
      or
      (
        recipient_type = 'guardian'
        and exists (
          select 1
          from public.guardians g
          join public.registrations r
            on r.id = g.registration_id
          where g.id = recipient_id::uuid
            and r.zone_id = public.current_app_zone_id()
        )
      )
    )
  );

-- ============================================================
-- 30. NOTIFICATION LOG POLICIES
-- ============================================================

create policy notification_logs_hq_read
  on public.notification_logs
  for select
  to authenticated
  using (public.is_hq_admin());

create policy notification_logs_hq_manage
  on public.notification_logs
  for all
  to authenticated
  using (public.is_hq_admin())
  with check (public.is_hq_admin());

create policy notification_logs_zone_read
  on public.notification_logs
  for select
  to authenticated
  using (
    public.is_zone_admin()
    and exists (
      select 1
      from public.notifications n
      where n.id = notification_logs.notification_id
        and n.recipient_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
        and (
          (
            n.recipient_type = 'participant'
            and exists (
              select 1
              from public.registrations r
              where r.id = n.recipient_id::uuid
                and r.zone_id = public.current_app_zone_id()
            )
          )
          or
          (
            n.recipient_type = 'guardian'
            and exists (
              select 1
              from public.guardians g
              join public.registrations r
                on r.id = g.registration_id
              where g.id = n.recipient_id::uuid
                and r.zone_id = public.current_app_zone_id()
            )
          )
        )
    )
  );

-- ============================================================
-- 31. ZONE ACTIVATION CODE POLICIES
-- No direct client access to activation-code hashes.
-- HQ uses issue_zone_activation_code() instead.
-- ============================================================

create policy zone_activation_codes_hq_read
  on public.zone_activation_codes
  for select
  to authenticated
  using (public.is_hq_admin());

create policy zone_activation_codes_hq_manage
  on public.zone_activation_codes
  for all
  to authenticated
  using (public.is_hq_admin())
  with check (public.is_hq_admin());

-- ============================================================
-- 32. DATABASE PRIVILEGES
-- RLS controls rows; grants control table/column access.
-- Sensitive zone fields are deliberately excluded from client
-- SELECT privileges.
-- ============================================================

revoke all on public.zones from anon, authenticated;
revoke all on public.user_profiles from anon, authenticated;
revoke all on public.registrations from anon, authenticated;
revoke all on public.audit_logs from anon, authenticated;
revoke all on public.import_batches from anon, authenticated;
revoke all on public.import_rows from anon, authenticated;
revoke all on public.guardians from anon, authenticated;
revoke all on public.guardian_consent_templates from anon, authenticated;
revoke all on public.guardian_responses from anon, authenticated;
revoke all on public.import_templates from anon, authenticated;
revoke all on public.export_batches from anon, authenticated;
revoke all on public.export_rows from anon, authenticated;
revoke all on public.notification_templates from anon, authenticated;
revoke all on public.notifications from anon, authenticated;
revoke all on public.notification_logs from anon, authenticated;
revoke all on public.zone_activation_codes from anon, authenticated;

-- Public and authenticated users can read only safe zone fields.
grant select (
  id,
  name,
  slug,
  is_active,
  zone_id_code,
  is_activated,
  activated_at,
  created_at,
  updated_at
) on public.zones to anon, authenticated;

-- HQ can manage zones through RLS. These privileges permit writes;
-- the RLS policy restricts those writes to HQ administrators.
grant insert, update, delete on public.zones to authenticated;

grant select on public.user_profiles to authenticated;
grant insert, update, delete on public.user_profiles to authenticated;

grant insert on public.registrations to anon, authenticated;
grant select, insert, update, delete on public.registrations to authenticated;

grant select, insert, update, delete on public.audit_logs to authenticated;

grant select, insert, update, delete on public.import_batches to authenticated;
grant select, insert, update, delete on public.import_rows to authenticated;

grant insert on public.guardians to anon, authenticated;
grant select, insert, update, delete on public.guardians to authenticated;

grant select on public.guardian_consent_templates to anon, authenticated;
grant insert, update, delete on public.guardian_consent_templates to authenticated;

grant select, insert, update, delete on public.guardian_responses to authenticated;

grant select on public.import_templates to anon, authenticated;
grant insert, update, delete on public.import_templates to authenticated;

grant select, insert, update, delete on public.export_batches to authenticated;
grant select, insert, update, delete on public.export_rows to authenticated;

grant select on public.notification_templates to anon, authenticated;
grant insert, update, delete on public.notification_templates to authenticated;

grant select, insert, update, delete on public.notifications to authenticated;
grant select, insert, update, delete on public.notification_logs to authenticated;

-- Activation codes are accessible only through trusted functions.
revoke all on public.zone_activation_codes from anon, authenticated;

-- Service role needs backend access.
grant all on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

-- Sequence use for automatic Zone ID generation.
grant usage, select on sequence public.zone_id_code_seq to authenticated, service_role;

-- ============================================================
-- 33. SAFE HQ ZONE ADMIN DETAILS FUNCTION
-- admin_email is not exposed through public zone SELECT.
-- HQ can retrieve it through this protected function.
-- ============================================================

create or replace function public.get_hq_zone_admin_details()
returns table (
  zone_id uuid,
  zone_name text,
  zone_code text,
  admin_email text,
  is_activated boolean,
  activated_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_hq_admin() then
    raise exception 'HQ administrator access required';
  end if;

  return query
  select
    z.id,
    z.name,
    z.zone_id_code,
    z.admin_email,
    z.is_activated,
    z.activated_at
  from public.zones z
  order by z.zone_id_code;
end;
$$;

revoke all on function public.get_hq_zone_admin_details() from public, anon;
grant execute on function public.get_hq_zone_admin_details() to authenticated;

-- ============================================================
-- 34. FINAL VERIFICATION
-- ============================================================

do $$
declare
  zone_count integer;
  table_count integer;
begin
  select count(*) into zone_count
  from public.zones;

  select count(*) into table_count
  from information_schema.tables
  where table_schema = 'public'
    and table_name in (
      'zones',
      'user_profiles',
      'registrations',
      'audit_logs',
      'import_batches',
      'import_rows',
      'guardians',
      'guardian_consent_templates',
      'guardian_responses',
      'import_templates',
      'export_batches',
      'export_rows',
      'notification_templates',
      'notifications',
      'notification_logs',
      'zone_activation_codes'
    );

  if zone_count <> 106 then
    raise exception 'Expected 106 seeded zones, found %', zone_count;
  end if;

  if table_count <> 16 then
    raise exception 'Expected 16 tables, found %', table_count;
  end if;

  raise notice 'ITYPLC schema installed successfully.';
  raise notice 'Tables created: %', table_count;
  raise notice 'Official zones seeded: %', zone_count;
end;
$$;

commit;

-- ============================================================
-- END OF CONSOLIDATED ITYPLC 2027 SCHEMA
-- ============================================================
