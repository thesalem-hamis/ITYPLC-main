begin;

-- ---------------------------------------------------------------------------
-- Bulk upload template v3: adds Email column (needed for KingsPass).
-- New header order: Surname, Name, Title, Designation, KingsChat Username,
-- Phone Number, Email, Age Range. There is still no payment status column:
-- imported delegates always start unpaid and only become paid when HQ
-- confirms a voucher-backed payment submission.
-- ---------------------------------------------------------------------------

-- NEW ZONE (ITY-Z105) is a test zone: hide it from public registration so
-- nobody can register against it while it's being used internally.
update public.zones
set is_active = false
where zone_id_code = 'ITY-Z105';

-- Add email column to the import audit copy so uploaded emails are retained.
alter table public.import_rows
  add column if not exists email text;

commit;
