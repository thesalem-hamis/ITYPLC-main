// POST /functions/v1/zone-reset-password
// Resets a zone admin's password directly — no email link required.
// Validates the email belongs to an active zone_admin before updating.

import { createClient } from 'npm:@supabase/supabase-js@2'

const SITE_URL = Deno.env.get('SITE_URL')?.trim().replace(/\/+$/, '')
const CORS_ORIGINS = [SITE_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'].filter(
  (v): v is string => Boolean(v),
)

function corsHeaders(origin: string | null): Record<string, string> {
  const allowed = origin && CORS_ORIGINS.includes(origin) ? origin : (SITE_URL ?? '*')
  return {
    'Access-Control-Allow-Origin': allowed,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

function json(body: unknown, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(origin), 'Content-Type': 'application/json' },
  })
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin')
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(origin) })
  if (req.method !== 'POST') return json({ error: 'Method not allowed.' }, 405, origin)

  const url = Deno.env.get('SUPABASE_URL')
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
  if (!url || !serviceKey) return json({ error: 'Server misconfigured.' }, 500, origin)

  let body: Record<string, unknown>
  try {
    body = (await req.json()) as Record<string, unknown>
  } catch {
    return json({ error: 'Invalid request body.' }, 400, origin)
  }

  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''

  if (!email || !email.includes('@')) return json({ error: 'A valid email address is required.' }, 400, origin)
  if (password.length < 8) return json({ error: 'Password must be at least 8 characters.' }, 400, origin)

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })

  // Look up the user by email.
  const { data: listData, error: listErr } = await admin.auth.admin.listUsers({ perPage: 1000 })
  if (listErr) return json({ error: 'Could not look up account.' }, 500, origin)

  const authUser = listData.users.find((u) => u.email?.toLowerCase() === email)
  if (!authUser) return json({ error: 'No account found with that email address.' }, 404, origin)

  // Confirm they are an active zone_admin.
  const { data: profile, error: profileErr } = await admin
    .from('user_profiles')
    .select('role, is_active')
    .eq('id', authUser.id)
    .maybeSingle()

  if (profileErr) return json({ error: 'Could not verify account.' }, 500, origin)
  if (!profile || profile.role !== 'zone_admin') {
    return json({ error: 'No zone account found with that email address.' }, 404, origin)
  }
  if (!profile.is_active) {
    return json({ error: 'This account has been deactivated. Contact HQ.' }, 403, origin)
  }

  // Update the password directly.
  const { error: updateErr } = await admin.auth.admin.updateUserById(authUser.id, { password })
  if (updateErr) return json({ error: 'Could not update password. Please try again.' }, 500, origin)

  return json({ ok: true }, 200, origin)
})
