

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'publications',
  'publications',
  false,
  52428800, -- 50 MB
  array['application/pdf', 'text/csv']
)
on conflict (id) do nothing;

-- No public/anon policies are created on purpose: the bucket is private and
-- only the service role (Edge Functions) reads/writes it. Downloads are
-- short-lived signed URLs created server-side.