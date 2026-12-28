-- King's Pass colour classification and notification tracking

-- 1. Add King's Pass classification columns to registrations (backward compatible, nullable)
alter table public.registrations
  add column if not exists kingspass_ticket_category text,
  add column if not exists kingspass_ticket_id text,
  add column if not exists kingspass_colour_scheme jsonb,
  add column if not exists kingspass_eligible boolean not null default false;

-- Index for querying eligible paid delegates by colour category
create index if not exists idx_registrations_kingspass_eligible
  on public.registrations(kingspass_eligible, payment_status);

create index if not exists idx_registrations_kingspass_ticket_category
  on public.registrations(kingspass_ticket_category);

-- 2. Configurable zone + designation → ticket category + colour scheme mapping
-- This is the single source of truth for classification. Organisers can add/update rows.
create table if not exists public.kings_pass_classification_mapping (
  id uuid primary key default gen_random_uuid(),
  zone_id uuid not null references public.zones(id) on delete cascade,
  designation text not null,
  ticket_category text not null,
  ticket_id text,
  colour_scheme jsonb not null default '[]'::jsonb,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (zone_id, designation)
);

create index if not exists idx_kingspass_mapping_zone_designation
  on public.kings_pass_classification_mapping(zone_id, designation);

-- RLS
alter table public.kings_pass_classification_mapping enable row level security;

drop policy if exists "kingspass_mapping_admin_all"
  on public.kings_pass_classification_mapping;

create policy "kingspass_mapping_admin_all"
  on public.kings_pass_classification_mapping
  for all
  to authenticated
  using (true)
  with check (true);

-- 3. Notification delivery tracking
create table if not exists public.kings_chat_notifications (
  id uuid primary key default gen_random_uuid(),
  registration_id uuid not null references public.registrations(id) on delete cascade,
  ticket_id text,
  kcusername text not null,
  message text not null,
  status text not null default 'pending'
    check (status in ('pending', 'sending', 'delivered', 'failed', 'unknown', 'accepted')),
  error_message text,
  error_code text,
  api_response jsonb,
  attempt_number integer not null default 1,
  sent_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

grant select, insert, update on public.kings_chat_notifications to service_role;

create index if not exists idx_kingschat_notifications_registration
  on public.kings_chat_notifications(registration_id);

create index if not exists idx_kingschat_notifications_status
  on public.kings_chat_notifications(status);

create index if not exists idx_kingschat_notifications_created
  on public.kings_chat_notifications(created_at desc);

-- RLS
alter table public.kings_chat_notifications enable row level security;

drop policy if exists "kingschat_notifications_admin_all"
  on public.kings_chat_notifications;

create policy "kingschat_notifications_admin_all"
  on public.kings_chat_notifications
  for all
  to authenticated
  using (true)
  with check (true);

-- 4. RPC: auto-classify a registration (assign ticket category + colour scheme)
create or replace function public.classify_kingspass_registration(p_registration_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_zone_id uuid;
  v_designation text;
  v_mapping record;
begin
  select r.zone_id, r.designation into v_zone_id, v_designation
  from public.registrations r where r.id = p_registration_id;

  if v_zone_id is null or v_designation is null then
    return;
  end if;

  -- Look up the classification mapping for this zone + designation
  select * into v_mapping
  from public.kings_pass_classification_mapping
  where zone_id = v_zone_id
    and designation = v_designation
    and is_active = true
  limit 1;

  if found then
    update public.registrations
    set kingspass_ticket_category = v_mapping.ticket_category,
        kingspass_ticket_id = v_mapping.ticket_id,
        kingspass_colour_scheme = v_mapping.colour_scheme,
        updated_at = now()
    where id = p_registration_id;
  else
    -- No mapping found: leave fields null so admin can flag it
    update public.registrations
    set kingspass_ticket_category = null,
        kingspass_ticket_id = null,
        kingspass_colour_scheme = null,
        updated_at = now()
    where id = p_registration_id;
  end if;
end;
$$;

-- 5. RPC: set King's Pass eligibility (called when payment is confirmed)
create or replace function public.set_kingspass_eligibility(
  p_registration_id uuid,
  p_eligible boolean
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.registrations
  set kingspass_eligible = p_eligible,
      updated_at = now()
  where id = p_registration_id;
end;
$$;

grant execute on function public.classify_kingspass_registration(uuid) to service_role;
grant execute on function public.set_kingspass_eligibility(uuid, boolean) to service_role;

-- 6. Seed the 18 existing King's Pass ticket categories mapping
-- Note: ticket_id values are placeholders -- replace with actual IDs from GET /api/public/tickets
insert into public.kings_pass_classification_mapping (
  zone_id, designation, ticket_category, ticket_id, colour_scheme, is_active
)
select z.id, m.designation, m.ticket_category, m.ticket_id, m.colour_scheme, true
from public.zones z
cross join (values
  -- Nigerian zones + international zones use the same designation mapping
  -- Single colour schemes
  ('Zonal Manager', 'Zonal Manager', null, '["Green"]'::jsonb),
  ('Teens Church Pastor', 'Teens Church Pastor', null, '["Green"]'::jsonb),
  ('Teens Church Coordinator', 'Teens Church Coordinator', null, '["Green"]'::jsonb),
  ('TeeVo Club President', 'TeeVo Club President', null, '["Blue"]'::jsonb),
  ('Royalties Fellowship Leader', 'Royalties Fellowship Leader', null, '["Blue"]'::jsonb),
  ('Cell Leader', 'Cell Leader', null, '["Blue"]'::jsonb),
  ('Nominated Delegate', 'Nominated Delegates & Others', null, '["Purple"]'::jsonb),
  -- Two-colour schemes
  ('Group Pastor', 'Group Pastor', null, '["Red","Yellow"]'::jsonb),
  ('Youth Church Pastor', 'Youth Church Pastor', null, '["Green","Pink"]'::jsonb),
  ('Youth Church Coordinator', 'Youth Church Coordinator', null, '["Green","Pink"]'::jsonb),
  ('Love World Graduate Network Coordinator/Leader', 'Loveworld Graduate Network Coordinator/Leader', null, '["Red","Yellow"]'::jsonb),
  ('Inner City Missions for Youth Coordinator/Leader', 'Inner City Missions for Youth Coordinator/Leader', null, '["Red","Yellow"]'::jsonb),
  -- International delegate variants reuse the same categories per requirement
  ('TeeVo Club President', 'International Delegate TeeVo Club President', null, '["Blue","Yellow"]'::jsonb),
  ('TeeVo Club Leader/Executive', 'TeeVo Club Leader/Executive', null, '["Blue","Yellow"]'::jsonb),
  ('TeeVo Club Leader/Executive', 'International Delegate TeeVo Club Leader/Executive', null, '["Blue","Yellow"]'::jsonb),
  ('Royalties Fellowship Leader', 'International Delegate Royalties Fellowship Leader', null, '["Blue","Yellow"]'::jsonb),
  ('Cell Leader', 'International Delegate Cell Leader', null, '["Blue","Yellow"]'::jsonb),
  ('Nominated Delegate', 'International Delegate Nominee', null, '["Purple","Pink"]'::jsonb)
) as m(designation, ticket_category, ticket_id, colour_scheme)
on conflict (zone_id, designation) do nothing;
