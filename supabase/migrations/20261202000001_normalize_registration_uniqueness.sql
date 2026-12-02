-- Reserve every normalized email and KingsChat handle already in use, then
-- prevent new registrations from reusing one. Existing rows are preserved.

begin;

drop index if exists public.registrations_email_unique;
drop index if exists public.registrations_kingschat_unique;

create table if not exists private.registration_identity_reservations (
  identity_type text not null check (identity_type in ('email', 'kingschat')),
  normalized_value text not null,
  primary key (identity_type, normalized_value)
);

revoke all privileges on table private.registration_identity_reservations
  from public, anon, authenticated;

insert into private.registration_identity_reservations (identity_type, normalized_value)
select distinct 'email', lower(trim(email))
from public.registrations
where email is not null and length(trim(email)) > 0
on conflict do nothing;

insert into private.registration_identity_reservations (identity_type, normalized_value)
select distinct
  'kingschat',
  lower(regexp_replace(trim(kingschat_username), '^@+', ''))
from public.registrations
where kingschat_username is not null
  and length(trim(regexp_replace(trim(kingschat_username), '^@+', ''))) > 0
on conflict do nothing;

create or replace function private.reserve_registration_identity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_email text := nullif(lower(trim(new.email)), '');
  v_handle text := nullif(
    lower(regexp_replace(trim(new.kingschat_username), '^@+', '')),
    ''
  );
  v_old_email text;
  v_old_handle text;
begin
  if tg_op = 'UPDATE' then
    v_old_email := nullif(lower(trim(old.email)), '');
    v_old_handle := nullif(
      lower(regexp_replace(trim(old.kingschat_username), '^@+', '')),
      ''
    );
  end if;

  if v_email is not null
    and (tg_op = 'INSERT' or v_email is distinct from v_old_email)
  then
    insert into private.registration_identity_reservations
      (identity_type, normalized_value)
    values ('email', v_email)
    on conflict do nothing;

    if not found then
      raise exception using
        errcode = '23505',
        message = 'A registration with this email address already exists.',
        constraint = 'registration_email_identity_unique';
    end if;
  end if;

  if v_handle is not null
    and (tg_op = 'INSERT' or v_handle is distinct from v_old_handle)
  then
    insert into private.registration_identity_reservations
      (identity_type, normalized_value)
    values ('kingschat', v_handle)
    on conflict do nothing;

    if not found then
      raise exception using
        errcode = '23505',
        message = 'A registration with this KingsChat handle already exists.',
        constraint = 'registration_kingschat_identity_unique';
    end if;
  end if;

  return new;
end;
$function$;

revoke all privileges on function private.reserve_registration_identity()
  from public, anon, authenticated;

drop trigger if exists registrations_reserve_identity
  on public.registrations;

create trigger registrations_reserve_identity
before insert or update of email, kingschat_username
on public.registrations
for each row
execute function private.reserve_registration_identity();

commit;
