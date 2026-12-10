begin;

-- ---------------------------------------------------------------------------
-- Voucher-first payment flow.
--
-- HQ issues voucher spaces to a zone (allocate_zone_spaces, or by confirming
-- a zone voucher top-up, which credits zone_registration_capacity). A zone may
-- only submit a delegate payment batch when its unused voucher spaces cover
-- every selected delegate; pending submissions reserve their spaces so the
-- same voucher cannot be spent twice. HQ approval re-checks the voucher, and
-- the existing capacity trigger deducts one space per confirmed delegate.
-- ---------------------------------------------------------------------------

create or replace function public.submit_zone_payment_batch(
  p_actor_id uuid,
  p_registration_ids uuid[],
  p_amount_received numeric,
  p_reference text,
  p_evidence_path text,
  p_submission_id uuid default null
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
  if p_evidence_path is null
     or left(p_evidence_path, length(v_zone_id::text) + 1) <> (v_zone_id::text || '/') then
    raise exception 'Payment evidence must be uploaded to your zone folder' using errcode = '42501';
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

create or replace function public.confirm_payment_submission(
  p_actor_id uuid,
  p_submission_id uuid,
  p_evidence_verified boolean
)
returns table (
  registration_id uuid,
  ticket_token text,
  email text,
  first_name text,
  surname text,
  title text,
  zone_name text
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_submission public.payment_submissions%rowtype;
  v_registration_ids uuid[];
  v_now timestamptz := now();
  v_updated integer;
  v_approved integer;
  v_used integer;
begin
  if not exists (
    select 1 from public.user_profiles up
    where up.id = p_actor_id and up.role = 'hq_admin' and up.is_active = true
  ) then
    raise exception 'Only an active HQ administrator can confirm payment'
      using errcode = '42501';
  end if;
  if p_evidence_verified is distinct from true then
    raise exception 'Independently verify the payment evidence before confirming'
      using errcode = '22023';
  end if;

  select * into v_submission
  from public.payment_submissions ps
  where ps.id = p_submission_id
  for update;

  if not found or v_submission.status <> 'pending' then
    raise exception 'This payment submission is no longer pending' using errcode = '22023';
  end if;
  if v_submission.correction_requested_at is not null then
    raise exception 'This payment submission is awaiting a zone correction'
      using errcode = '22023';
  end if;
  if v_submission.amount_received <> v_submission.expected_amount then
    raise exception 'Payment discrepancy: expected % Espees but received % Espees',
      v_submission.expected_amount, v_submission.amount_received
      using errcode = '22023';
  end if;

  select array_agg(sp.registration_id order by sp.registration_id)
  into v_registration_ids
  from public.payment_submission_participants sp
  where sp.submission_id = p_submission_id and sp.is_active;

  if coalesce(cardinality(v_registration_ids), 0) = 0 then
    raise exception 'This payment submission has no active participants' using errcode = '22023';
  end if;
  perform 1
  from public.registrations r
  where r.id = any(v_registration_ids)
  order by r.id
  for update;

  if exists (
    select 1
    from public.payment_submission_participants sp
    join public.registrations r on r.id = sp.registration_id
    where sp.submission_id = p_submission_id
      and sp.is_active
      and (
        r.payment_submission_id is distinct from p_submission_id
        or r.payment_status <> 'unpaid'
        or r.payment_confirmed_at is not null
      )
  ) then
    raise exception 'Participants changed after this batch was submitted; request a correction'
      using errcode = '22023';
  end if;


  -- Voucher gate (approval side): the zone's issued voucher must still cover
  -- every delegate in this batch. The capacity trigger also deducts one space
  -- per confirmed delegate; this pre-check fails the whole approval cleanly
  -- instead of halfway through the batch.
  select coalesce(c.approved_spaces, 0), coalesce(c.used_spaces, 0)
    into v_approved, v_used
  from public.zones z
  left join public.zone_registration_capacity c on c.zone_id = z.id
  where z.id = v_submission.zone_id
  for update of c;

  if v_approved - v_used < cardinality(v_registration_ids) then
    raise exception 'This batch needs % delegate space(s) but only % unused voucher space(s) remain for the zone (issued %, used %). Issue more Espees voucher to the zone before approving.',
      cardinality(v_registration_ids), greatest(v_approved - v_used, 0), v_approved, v_used
      using errcode = '22023';
  end if;

  update public.registrations
  set payment_status = 'paid',
      payment_submission_id = null,
      payment_confirmed_at = v_now
  where id = any(v_registration_ids)
    and payment_submission_id = p_submission_id
    and payment_status = 'unpaid'
    and payment_confirmed_at is null;
  get diagnostics v_updated = row_count;
  if v_updated <> cardinality(v_registration_ids) then
    raise exception 'Some participants could not be confirmed; no payment was applied'
      using errcode = '22023';
  end if;

  insert into public.registration_tickets (registration_id)
  select unnest(v_registration_ids);

  update public.payment_submission_participants
  set is_active = false,
      confirmed_email_error = null,
      confirmed_email_sent_at = null
  where submission_id = p_submission_id and is_active;

  update public.payment_submissions
  set status = 'confirmed',
      confirmed_by = p_actor_id,
      confirmed_at = v_now,
      correction_note = null,
      correction_requested_at = null
  where id = p_submission_id;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (
    p_actor_id, 'payment.confirmed', 'payment_submission', p_submission_id,
    jsonb_build_object(
      'participant_count', cardinality(v_registration_ids),
      'amount_received', v_submission.amount_received,
      'evidence_independently_verified', p_evidence_verified
    )
  );

  return query
  select r.id, t.ticket_token, coalesce(r.email, r.guardian_email)::text, r.first_name, r.surname, r.title, z.name
  from public.registrations r
  join public.registration_tickets t on t.registration_id = r.id
  join public.zones z on z.id = r.zone_id
  where r.id = any(v_registration_ids)
  order by r.surname, r.first_name;
end;
$$;

revoke all on function public.confirm_payment_submission(uuid, uuid, boolean)
  from public, anon, authenticated;
grant execute on function public.confirm_payment_submission(uuid, uuid, boolean)
  to service_role;

commit;
