-- Classify all paid registrations that lack a King's Pass ticket category.
-- Uses the existing classify_kingspass_registration RPC which looks up
-- the zone + designation mapping in kings_pass_classification_mapping.
DO $$
DECLARE
    reg record;
BEGIN
    FOR reg IN
        SELECT r.id
        FROM public.registrations r
        WHERE r.payment_status = 'paid'
          AND r.kingspass_ticket_category IS NULL
          AND r.designation IS NOT NULL
          AND r.zone_id IS NOT NULL
    LOOP
        PERFORM public.classify_kingspass_registration(reg.id);
    END LOOP;
END $$;
