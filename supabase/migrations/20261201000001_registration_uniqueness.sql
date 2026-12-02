-- Registration uniqueness.
--
-- A person may register once with a given email address and once with a given
-- KingsChat handle. Phone numbers and names are NOT unique (a family may share
-- a phone, and names repeat). Uniqueness is case-insensitive.
--
-- Existing duplicate rows would make the unique indexes fail, so we check first
-- and raise a clear error instead of leaving the migration half-applied.

begin;

do $$
declare
  v_emails integer;
  v_handles integer;
begin
  select count(*) into v_emails
  from (
    select lower(email) as e
    from public.registrations
    where email is not null and length(trim(email)) > 0
    group by 1
    having count(*) > 1
  ) s;

  if v_emails > 0 then
    raise exception
      'Cannot add the unique email index: % duplicate email address(es) already exist. Resolve them first.',
      v_emails;
  end if;

  select count(*) into v_handles
  from (
    select lower(kingschat_username) as k
    from public.registrations
    where kingschat_username is not null and length(trim(kingschat_username)) > 0
    group by 1
    having count(*) > 1
  ) s;

  if v_handles > 0 then
    raise exception
      'Cannot add the unique KingsChat index: % duplicate handle(s) already exist. Resolve them first.',
      v_handles;
  end if;
end $$;

create unique index if not exists registrations_email_unique
  on public.registrations (lower(email))
  where email is not null and length(trim(email)) > 0;

create unique index if not exists registrations_kingschat_unique
  on public.registrations (lower(kingschat_username))
  where kingschat_username is not null and length(trim(kingschat_username)) > 0;

commit;