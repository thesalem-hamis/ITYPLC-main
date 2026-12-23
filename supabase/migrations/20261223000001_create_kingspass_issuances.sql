-- Create kingspass_issuances table (referenced by frontend, missing from DB)
CREATE TABLE IF NOT EXISTS public.kingspass_issuances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id uuid NOT NULL REFERENCES public.registrations(id) ON DELETE CASCADE,
  batch_id uuid NOT NULL,
  success boolean NOT NULL,
  error_message text,
  actor_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_kingspass_issuances_registration_id ON public.kingspass_issuances(registration_id);
CREATE INDEX IF NOT EXISTS idx_kingspass_issuances_batch_id ON public.kingspass_issuances(batch_id);
CREATE INDEX IF NOT EXISTS idx_kingspass_issuances_created_at ON public.kingspass_issuances(created_at DESC);

ALTER TABLE public.kingspass_issuances ENABLE ROW LEVEL SECURITY;

CREATE POLICY "kingspass_issuances_admin_all"
  ON public.kingspass_issuances
  FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.kingspass_issuances TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.kingspass_issuances TO service_role;

-- Add to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE public.kingspass_issuances;
