

begin;

alter table public.registrations
  add column if not exists email text,
  add column if not exists phone text,
  add column if not exists country text,
  add column if not exists guardian_email text,
  add column if not exists guardian_phone text,
  add column if not exists consent_acknowledged boolean not null default false;

-- Public online registrations must carry at least name + contact email/phone.
-- (Row-level insert is already gated by the registrations_public_insert policy;
-- this is a defence-in-depth column check for source = 'public'.)
do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'registrations_public_contact_check'
  ) then
    alter table public.registrations
      add constraint registrations_public_contact_check check (
        registration_source <> 'public'
        or (email is not null and phone is not null)
      );
  end if;
end $$;

commit;