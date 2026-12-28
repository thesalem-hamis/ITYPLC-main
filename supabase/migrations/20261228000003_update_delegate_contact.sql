-- Update delegate contact: email and King's Chat username
-- Target: delegate with email enwakendrick@gmail.com

update public.registrations
set
    email = 'addykoko11@gmail.com',
    kingschat_username = 'reenaobi',
    updated_at = now()
where email = 'enwakendrick@gmail.com';

-- Also update if the email was already changed or stored differently,
-- match by kingschat_username as fallback.
update public.registrations
set
    email = 'addykoko11@gmail.com',
    kingschat_username = 'reenaobi',
    updated_at = now()
where kingschat_username = 'reena'
  and email is distinct from 'addykoko11@gmail.com';
