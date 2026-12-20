-- Make payment evidence optional in zone payment submissions.
-- Zones no longer upload receipts; the total is auto-calculated from
-- selected delegates' fees.

create or replace function public.submit_zone_payment_batch(
  p_actor_id       uuid,
  p_registration_ids uuid[],
  p_amount_received numeric,
  p_reference      text,
  p_evidence_path  text default null,
  p_submission_id  uuid default null
)
returns table (submission_id uuid, expected_amount numeric, participant_count integer)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_zone_id uuid;
  v_submission_id uuid;
  v_requested integer;
  v_count integer;
  v_missing_fee integer;
  v_expected numeric;
  v_status text;
  v_correction_requested_at timestamptz;
  v_capacity public.zone_registration_capacity%rowtype;
  v_reserved integer;
  v_remaining integer;
begin
  select up.zone_id into v_zone_id
  from public.user_profiles up
  where up.id = p_actor_id
    and up.role = 'zone_admin'
    and up.is_active = true;

  if v_zone_id is null then
    raise exception 'Only an active zone administrator can submit a payment batch'
      using errcode = '42501';
  end if;

  if p_registration_ids is null or cardinality(p_registration_ids) = 0 then
    raise exception 'Select at least one participant' using errcode = '22023';
  end if;
  if cardinality(p_registration_ids) > 500 then
    raise exception 'A payment batch is limited to 500 participants' using errcode = '22023';
  end if;
  select count(distinct x)::integer into v_requested
  from unnest(p_registration_ids) as ids(x);
  if v_requested <> cardinality(p_registration_ids) then
    raise exception 'A participant can only appear once in a payment batch' using errcode = '22023';
  end if;

  if p_amount_received is null
     or p_amount_received < 0
     or p_amount_received > 9999999999.99
     or p_amount_received <> round(p_amount_received, 2) then
    raise exception 'Enter a valid amount received' using errcode = '22023';
  end if;
  if length(btrim(coalesce(p_reference, ''))) > 200 then
    raise exception 'Payment reference is too long' using errcode = '22023';
  end if;

  if p_submission_id is not null then
    select ps.status, ps.correction_requested_at
      into v_status, v_correction_requested_at
    from public.payment_submissions ps
    where ps.id = p_submission_id
      and ps.zone_id = v_zone_id
    for update;

    if not found or v_status <> 'pending' or v_correction_requested_at is null then
      raise exception 'This payment submission is not awaiting correction'
        using errcode = '42501';
    end if;
    v_submission_id := p_submission_id;
  end if;

  perform 1
  from public.registrations r
  where r.id = any(p_registration_ids)
    and r.zone_id = v_zone_id
    and r.registration_status = 'registered'
    and (
      r.payment_status = 'unpaid'
      or (r.payment_status = 'paid' and r.payment_confirmed_at is null)
    )
    and (r.payment_submission_id is null or r.payment_submission_id = p_submission_id)
  order by r.id
  for update;

  select
    count(*)::integer,
    count(*) filter (where public.registration_fee(r.designation) is null)::integer,
    coalesce(sum(public.registration_fee(r.designation)), 0)
  into v_count, v_missing_fee, v_expected
  from public.registrations r
  where r.id = any(p_registration_ids)
    and r.zone_id = v_zone_id
    and r.registration_status = 'registered'
    and (
      r.payment_status = 'unpaid'
      or (r.payment_status = 'paid' and r.payment_confirmed_at is null)
    )
    and (r.payment_submission_id is null or r.payment_submission_id = p_submission_id);

  if v_count <> v_requested then
    raise exception 'Some selected participants are unavailable, already confirmed, or in another pending batch'
      using errcode = '22023';
  end if;
  if v_missing_fee > 0 then
    raise exception 'A selected participant has no approved registration fee'
      using errcode = '22023';
  end if;

  -- Voucher gate: HQ must have issued voucher spaces (zone_registration_capacity)
  -- before a zone may submit. Pending submissions reserve spaces so two batches
  -- cannot spend the same voucher. A correction resubmission releases its own
  -- reservation first (excluded below).
  select * into v_capacity
  from public.zone_registration_capacity
  where zone_id = v_zone_id
  for update;
  if not found then
    insert into public.zone_registration_capacity (zone_id)
    values (v_zone_id)
    returning * into v_capacity;
  end if;

  select count(*)::integer into v_reserved
  from public.payment_submission_participants sp
  join public.payment_submissions ps on ps.id = sp.submission_id
  where ps.zone_id = v_zone_id
    and ps.status = 'pending'
    and sp.is_active
    and (p_submission_id is null or ps.id <> p_submission_id);

  v_remaining := v_capacity.approved_spaces - v_capacity.used_spaces - v_reserved;

  if v_capacity.approved_spaces <= 0 then
    raise exception 'No voucher has been issued to your zone yet. Ask HQ to issue Espees voucher before submitting a payment.'
      using errcode = '22023';
  end if;
  if v_remaining < v_count then
    raise exception 'This batch selects % delegate(s) but only % unused voucher space(s) remain (issued %, used %, reserved by pending submissions %). Ask HQ to issue more Espees voucher.',
      v_count, greatest(v_remaining, 0), v_capacity.approved_spaces,
      v_capacity.used_spaces, v_reserved
      using errcode = '22023';
  end if;

  if v_submission_id is null then
    insert into public.payment_submissions (
      zone_id, submitted_by, amount_received, expected_amount, reference, evidence_path
    )
    values (
      v_zone_id, p_actor_id, p_amount_received, v_expected,
      nullif(btrim(coalesce(p_reference, '')), ''), p_evidence_path
    )
    returning id into v_submission_id;
  else
    update public.registrations
    set payment_submission_id = null
    where payment_submission_id = v_submission_id
      and not (id = any(p_registration_ids));

    update public.payment_submission_participants
    set is_active = false
    where payment_submission_participants.submission_id = v_submission_id
      and is_active;

    update public.payment_submissions
    set submitted_by = p_actor_id,
        amount_received = p_amount_received,
        expected_amount = v_expected,
        reference = nullif(btrim(coalesce(p_reference, '')), ''),
        evidence_path = p_evidence_path,
        correction_note = null,
        correction_requested_at = null
    where id = v_submission_id;
  end if;

  insert into public.payment_submission_participants (
    submission_id, registration_id, fee_amount
  )
  select v_submission_id, r.id, public.registration_fee(r.designation)
  from public.registrations r
  where r.id = any(p_registration_ids)
    and r.zone_id = v_zone_id;

  update public.registrations
  set payment_status = 'unpaid',
      payment_submission_id = v_submission_id
  where id = any(p_registration_ids)
    and zone_id = v_zone_id;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (
    p_actor_id,
    case when p_submission_id is null then 'payment.submitted' else 'payment.corrected' end,
    'payment_submission',
    v_submission_id,
    jsonb_build_object(
      'participant_count', v_count,
      'amount_received', p_amount_received,
      'expected_amount', v_expected
    )
  );

  return query select v_submission_id, v_expected, v_count;
end;
$$;

revoke all on function public.submit_zone_payment_batch(uuid, uuid[], numeric, text, text, uuid)
  from public, anon, authenticated;
grant execute on function public.submit_zone_payment_batch(uuid, uuid[], numeric, text, text, uuid)
  to service_role;
