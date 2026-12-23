-- One-time reconciliation: sync used_spaces with actual paid registrations per zone
update public.zone_registration_capacity c
set used_spaces = coalesce(p.paid_count, 0),
    updated_at = now()
from (
  select zone_id, count(*)::int as paid_count
  from public.registrations
  where payment_status = 'paid'
  group by zone_id
) p
where c.zone_id = p.zone_id;

-- For zones with no paid registrations, ensure used_spaces = 0
update public.zone_registration_capacity
set used_spaces = 0, updated_at = now()
where zone_id not in (select distinct zone_id from public.registrations where payment_status = 'paid');
