-- ITYPLC 2027 - Phase 6: HQ analytics and participant-management auditing.

-- One call returns every number the HQ dashboard needs, computed from real rows.
-- SECURITY INVOKER: Row Level Security still applies, and the explicit check makes the
-- HQ-only intent clear (a zone staff member would otherwise only ever see their own zone).
create function public.hq_dashboard_stats()
returns jsonb
language plpgsql
stable
security invoker
set search_path = ''
as $$
begin
  if not public.is_hq() then
    raise exception 'HQ access required' using errcode = '42501';
  end if;

  return jsonb_build_object(
    'total',   (select count(*) from public.registrations),
    'paid',    (select count(*) from public.registrations where payment_status = 'paid'),
    'unpaid',  (select count(*) from public.registrations where payment_status = 'unpaid'),
    'online',  (select count(*) from public.registrations where source = 'online'),
    'bulk',    (select count(*) from public.registrations where source = 'bulk_upload'),
    -- Every approved option appears, including those with zero registrations.
    'age_ranges', (
      select coalesce(jsonb_agg(jsonb_build_object('label', a.label, 'count', coalesce(c.n, 0)) order by a.ord), '[]'::jsonb)
      from unnest(array['13–18', '19–25', '26–35']) with ordinality as a(label, ord)
      left join (select age_range, count(*) as n from public.registrations group by age_range) c on c.age_range = a.label
    ),
    'designations', (
      select coalesce(jsonb_agg(jsonb_build_object('label', d.label, 'count', coalesce(c.n, 0)) order by d.ord), '[]'::jsonb)
      from unnest(array['Bro', 'Sis', 'Pastor', 'Teens Coordinator', 'Youth Pastor', 'Tevoo Club Leader']) with ordinality as d(label, ord)
      left join (select designation, count(*) as n from public.registrations group by designation) c on c.designation = d.label
    ),
    -- Every zone appears, including those with no registrations yet.
    'zones', (
      select coalesce(jsonb_agg(jsonb_build_object(
               'id', z.id, 'name', z.name,
               'total', coalesce(c.total, 0), 'paid', coalesce(c.paid, 0), 'unpaid', coalesce(c.unpaid, 0)
             ) order by coalesce(c.total, 0) desc, z.name), '[]'::jsonb)
      from public.zones z
      left join (
        select zone_id,
               count(*) as total,
               count(*) filter (where payment_status = 'paid') as paid,
               count(*) filter (where payment_status = 'unpaid') as unpaid
        from public.registrations group by zone_id
      ) c on c.zone_id = z.id
    )
  );
end;
$$;

revoke all on function public.hq_dashboard_stats() from public, anon;
grant execute on function public.hq_dashboard_stats() to authenticated;

-- Audit trail: keeps Phase 5 behaviour (creation, batch, attestation, payment changes) and now also
-- records edits to participant details (which fields changed, never their values) with the actor.
create or replace function public.registrations_audit()
returns trigger
language plpgsql security definer
set search_path = ''
as $$
declare
  v_changed text[];
begin
  if tg_op = 'INSERT' then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, zone_id, metadata)
    values (
      auth.uid(), 'registration.created', 'registration', new.id, new.zone_id,
      jsonb_build_object('source', new.source, 'payment_status', new.payment_status, 'import_batch_id', new.import_batch_id)
      || case when new.source = 'bulk_upload' and new.payment_status = 'paid'
              then jsonb_build_object('payment_attestation', 'zone_attestation')
              else '{}'::jsonb end
    );
    return new;
  end if;

  if new.payment_status is distinct from old.payment_status then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, zone_id, metadata)
    values (auth.uid(), 'payment.status_changed', 'registration', new.id, new.zone_id,
            jsonb_build_object('from', old.payment_status, 'to', new.payment_status, 'source', 'manual'));
  end if;

  select coalesce(array_agg(f order by f), '{}') into v_changed from (
    select 'first_name' f where new.first_name is distinct from old.first_name
    union all select 'surname' where new.surname is distinct from old.surname
    union all select 'kingschat_username' where new.kingschat_username is distinct from old.kingschat_username
    union all select 'designation' where new.designation is distinct from old.designation
    union all select 'title' where new.title is distinct from old.title
    union all select 'age_range' where new.age_range is distinct from old.age_range
    union all select 'email' where new.email is distinct from old.email
    union all select 'phone' where new.phone is distinct from old.phone
    union all select 'country' where new.country is distinct from old.country
    union all select 'church_branch' where new.church_branch is distinct from old.church_branch
    union all select 'workshop_interests' where new.workshop_interests is distinct from old.workshop_interests
    union all select 'guardian_email' where new.guardian_email is distinct from old.guardian_email
    union all select 'guardian_phone' where new.guardian_phone is distinct from old.guardian_phone
    union all select 'consent_acknowledged' where new.consent_acknowledged is distinct from old.consent_acknowledged
  ) s;

  if cardinality(v_changed) > 0 then
    insert into public.audit_logs (actor_id, action, entity_type, entity_id, zone_id, metadata)
    values (auth.uid(), 'registration.updated', 'registration', new.id, new.zone_id,
            jsonb_build_object('fields', to_jsonb(v_changed), 'source', 'manual'));
  end if;
  return new;
end;
$$;
