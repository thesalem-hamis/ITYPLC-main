-- Fix: confirm_payment_submission must increment used_spaces on zone_registration_capacity
-- so zone balance reflects consumed voucher spaces after payment approval.

create or replace function public.confirm_payment_submission(
  p_actor_id uuid,
  p_submission_id uuid,
  p_evidence_verified boolean
)
returns table (
  registration_id uuid, ticket_token text, email text, first_name text, surname text, title text, zone_name text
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
  v_actor_role text;
  v_actor_zone_id uuid;
begin
  select up.role, up.zone_id into v_actor_role, v_actor_zone_id
  from public.user_profiles up where up.id = p_actor_id and up.is_active = true;

  if v_actor_role is null or v_actor_role not in ('hq_admin', 'zone_admin') then
    raise exception 'Only an active administrator can confirm payment' using errcode = '42501';
  end if;

  if p_evidence_verified is distinct from true then
    raise exception 'Independently verify the payment evidence before confirming' using errcode = '22023';
  end if;

  select * into v_submission from public.payment_submissions ps where ps.id = p_submission_id for update;
  if not found or v_submission.status <> 'pending' then
    raise exception 'This payment submission is no longer pending' using errcode = '22023';
  end if;
  if v_submission.correction_requested_at is not null then
    raise exception 'This payment submission is awaiting a zone correction' using errcode = '22023';
  end if;
  if v_submission.amount_received <> v_submission.expected_amount then
    raise exception 'Payment discrepancy: the received amount does not match the expected amount.' using errcode = '22023';
  end if;

  if v_actor_role = 'zone_admin' and v_submission.zone_id <> v_actor_zone_id then
    raise exception 'You can only confirm payment submissions from your own zone' using errcode = '42501';
  end if;

  select array_agg(sp.registration_id order by sp.registration_id) into v_registration_ids
  from public.payment_submission_participants sp where sp.submission_id = p_submission_id and sp.is_active;

  if coalesce(cardinality(v_registration_ids), 0) = 0 then
    raise exception 'This payment submission has no active participants' using errcode = '22023';
  end if;

  perform 1 from public.registrations r where r.id = any(v_registration_ids) order by r.id for update;

  if exists (
    select 1 from public.payment_submission_participants sp
    join public.registrations r on r.id = sp.registration_id
    where sp.submission_id = p_submission_id and sp.is_active
      and (r.payment_submission_id is distinct from p_submission_id or r.payment_status <> 'unpaid' or r.payment_confirmed_at is not null)
  ) then
    raise exception 'Participants changed after this batch was submitted; request a correction' using errcode = '22023';
  end if;

  select coalesce(c.approved_spaces, 0), coalesce(c.used_spaces, 0) into v_approved, v_used
  from public.zones z left join public.zone_registration_capacity c on c.zone_id = z.id where z.id = v_submission.zone_id for update of z;

  if v_approved - v_used < cardinality(v_registration_ids) then
    raise exception 'This batch needs more delegate spaces than are currently unused for your zone. Issue more Espees voucher to the zone before approving.' using errcode = '22023';
  end if;

  update public.registrations
  set payment_status = 'paid', payment_submission_id = null, payment_confirmed_at = v_now
  where id = any(v_registration_ids) and payment_submission_id = p_submission_id
    and payment_status = 'unpaid' and payment_confirmed_at is null;
  get diagnostics v_updated = row_count;
  if v_updated <> cardinality(v_registration_ids) then
    raise exception 'Some participants could not be confirmed; no payment was applied' using errcode = '22023';
  end if;

  -- Mark confirmed delegates as King's Pass eligible
  foreach v_rid in array v_registration_ids loop
    perform public.set_kingspass_eligibility(v_rid, true);
  end loop;

  insert into public.registration_tickets (registration_id) select unnest(v_registration_ids);

  update public.payment_submission_participants
  set is_active = false, confirmed_email_error = null, confirmed_email_sent_at = null
  where submission_id = p_submission_id and is_active;

  update public.payment_submissions
  set status = 'confirmed', confirmed_by = p_actor_id, confirmed_at = v_now, correction_note = null, correction_requested_at = null
  where id = p_submission_id;

  -- Track payment (espees) not delegate count. Increment by submission expected amount.
  update public.zone_registration_capacity
  set used_spaces = used_spaces + coalesce(v_submission.expected_amount, 0)::int, updated_at = v_now
  where zone_id = v_submission.zone_id;

  insert into public.audit_logs (actor_id, action, entity_type, entity_id, metadata)
  values (p_actor_id, 'payment.confirmed', 'payment_submission', p_submission_id,
    jsonb_build_object('participant_count', cardinality(v_registration_ids), 'amount_received', v_submission.amount_received,
      'evidence_independently_verified', p_evidence_verified));

  return query
  select r.id, t.ticket_token, coalesce(r.email, r.guardian_email)::text, r.first_name, r.surname, r.title, z.name
  from public.registrations r
  join public.registration_tickets t on t.registration_id = r.id
  join public.zones z on z.id = r.zone_id
  where r.id = any(v_registration_ids) order by r.surname, r.first_name;
end;
$$;

grant execute on function public.confirm_payment_submission(uuid, uuid, boolean) to service_role;
