-- Allow authenticated HQ admins to update delegate designation (and other editable fields)
GRANT UPDATE (
  first_name,
  surname,
  email,
  phone,
  kingschat_username,
  designation,
  title,
  age_group,
  country
) ON public.registrations TO authenticated;
