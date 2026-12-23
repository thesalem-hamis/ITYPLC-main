-- Remove delegate-count-based used_spaces mutation; payment drives used_spaces now.
create or replace function public.guard_registration_capacity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'INSERT' then
    if new.payment_status is distinct from 'unpaid'
       or new.payment_submission_id is not null
       or new.payment_confirmed_at is not null then
      raise exception 'New registrations must begin unpaid and unconfirmed'
        using errcode = '42501';
    end if;
    return new;
  end if;
  return new;
end;
$$;
