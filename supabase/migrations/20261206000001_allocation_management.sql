-- Allocation management: reject zone payments, reverse delegate payment
-- confirmations, and a per-zone allocation overview.
--
-- Reuses the existing capacity / payment / allocation / transaction tables and
-- the guard_registration_capacity() trigger. Nothing here duplicates the
-- allocation ledger; reversals rely on the trigger to restore used_spaces and
-- append a 'reversal' transaction, and this migration only records who/why.

begin;

-- ---------------------------------------------------------------------------
-- zone_registration_payments: record who rejected and when
-- ---------------------------------------------------------------------------

alter table public.zone_registration_payments
  add column if not exists rejected_by uuid references auth.users(id) on delete set null,
  add column if not exists rejected_at timestamptz;

-- ---------------------------------------------------------------------------
-- Reject a pending zone payment (HQ only)
-- ---------------------------------------------------------------------------

create or replace function public.reject_zone_registration_payment(
  p_actor_id  uuid,
  p_payment_id uuid,
  p_reason    text
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_payment public.zone_registration_payments%rowtype;
begin
  if not exists (
    select 1 from public.user_profiles
    where id = p_actor_id and role = 'hq_admin' and is_active = true
  ) then
    raise exception 'Only an active HQ administrator can reject zone payments'
      using errcode = '42501';
  end if;

  if p_reason is null or length(btrim(p_reason)) = 0 then
    raise exception 'A reason is required to reject a payment' using errcode = '22023';
  end if;

  select * into v_payment
  from public.zone_registration_payments
  where id = p_payment_id
  for update;
  if not found then
    raise exception 'Zone payment not found' using errcode = '22023';
  end if;
  if v_payment.status <> 'pending' then
    raise exception 'This zone payment is no longer pending' using errcode = '22023';
  end if;

  update public.zone_registration_payments
  set status = 'rejected',
      rejection_reason = btrim(p_reason),
      rejected_by = p_actor_id,
      rejected_at = now(),
      updated_at = now()
  where id = p_payment_id;

  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (
    p_actor_id, 'zone_payment.rejected', 'zone_registration_payment', p_payment_id,
    jsonb_build_object('zone_id', v_payment.zone_id, 'reason', btrim(p_reason))
  );
end;
$$;

revoke all on function public.reject_zone_registration_payment(uuid, uuid, text) from public, anon;
grant execute on function public.reject_zone_registration_payment(uuid, uuid, text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Reverse a delegate payment confirmation (HQ only)
--
-- The guard_registration_capacity() trigger restores used_spaces and appends a
-- 'reversal' transaction when payment_status goes paid -> unpaid, so this
-- function only flips the status, records who/why, and keeps history intact.
-- ---------------------------------------------------------------------------

create or replace function public.reverse_registration_payment(
  p_actor_id        uuid,
  p_registration_id uuid,
  p_reason          text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_registration public.registrations%rowtype;
begin
  if not exists (
    select 1 from public.user_profiles
    where id = p_actor_id and role = 'hq_admin' and is_active = true
  ) then
    raise exception 'Only an active HQ administrator can reverse payments'
      using errcode = '42501';
  end if;

  if p_reason is null or length(btrim(p_reason)) = 0 then
    raise exception 'A reason is required to reverse a payment' using errcode = '22023';
  end if;

  select * into v_registration
  from public.registrations
  where id = p_registration_id
  for update;
  if not found then
    raise exception 'Registration not found' using errcode = '22023';
  end if;
  if v_registration.payment_status <> 'paid' or v_registration.payment_confirmed_at is null then
    raise exception 'This delegate payment is not confirmed' using errcode = '22023';
  end if;

  update public.registrations
  set payment_status = 'unpaid',
      payment_confirmed_at = null,
      payment_submission_id = null
  where id = p_registration_id;

  insert into public.audit_logs(actor_id, action, entity_type, entity_id, metadata)
  values (
    p_actor_id, 'payment.reversed', 'registration', p_registration_id,
    jsonb_build_object(
      'reason', btrim(p_reason),
      'zone_id', v_registration.zone_id,
      'previous_payment_confirmed_at', v_registration.payment_confirmed_at
    )
  );

  return true;
end;
$$;

revoke all on function public.reverse_registration_payment(uuid, uuid, text) from public, anon;
grant execute on function public.reverse_registration_payment(uuid, uuid, text) to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Per-zone allocation overview (security invoker: RLS still applies)
-- ---------------------------------------------------------------------------

drop view if exists public.zone_allocation_overview;

create view public.zone_allocation_overview
with (security_invoker = true) as
select
  z.id as zone_id,
  z.name as zone_name,
  z.zone_id_code,
  coalesce(c.approved_spaces, 0) as approved_spaces,
  coalesce(c.used_spaces, 0) as used_spaces,
  greatest(coalesce(c.approved_spaces, 0) - coalesce(c.used_spaces, 0), 0) as remaining_spaces,
  coalesce(p.confirmed_amount, 0) as confirmed_amount,
  coalesce(p.confirmed_payments, 0) as confirmed_payments
from public.zones z
left join public.zone_registration_capacity c on c.zone_id = z.id
left join (
  select zone_id,
         sum(amount_received) as confirmed_amount,
         count(*) as confirmed_payments
  from public.zone_registration_payments
  where status = 'confirmed'
  group by zone_id
) p on p.zone_id = z.id
where public.is_hq_admin()
   or (public.is_zone_admin() and z.id = public.current_app_zone_id());

grant select on public.zone_allocation_overview to authenticated;

commit;