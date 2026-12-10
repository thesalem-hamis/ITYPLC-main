begin;

-- Realtime invalidation for voucher/payment balances: the client subscribes to
-- postgres_changes on these tables and refetches. Tables must be in the
-- supabase_realtime publication, otherwise no events are delivered.
do $$
declare
  v_table text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach v_table in array array[
      'zones',
      'zone_registration_capacity',
      'registration_allocations',
      'payment_submissions',
      'payment_submission_participants',
      'zone_registration_payments'
    ]
    loop
      if not exists (
        select 1
        from pg_publication_tables
        where pubname = 'supabase_realtime'
          and schemaname = 'public'
          and tablename = v_table
      ) then
        execute format('alter publication supabase_realtime add table public.%I', v_table);
      end if;
    end loop;
  end if;
end
$$;

commit;
