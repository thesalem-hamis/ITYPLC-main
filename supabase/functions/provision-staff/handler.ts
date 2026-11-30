// Pure request handler for the provision-staff Edge Function. All side effects go through
// `deps`, so the authorization logic can be tested without Deno or a live Supabase project.

export type StaffRole = 'hq_admin' | 'zone_staff'

export interface ProvisionDeps {
  allowedOrigin: string
  /** Resolve the caller's user id from their JWT, or null if the token is invalid. */
  getCallerId(jwt: string): Promise<string | null>
  /** Role from public.profiles (never from JWT metadata), or null if the caller has no profile. */
  getRole(userId: string): Promise<StaffRole | null>
  zoneExists(zoneId: number): Promise<boolean>
  inviteUser(email: string): Promise<{ userId: string } | { error: 'exists' | 'failed' }>
  createProfile(args: { userId: string; fullName: string; role: StaffRole; zoneId: number | null; actorId: string }): Promise<boolean>
  deleteUser(userId: string): Promise<void>
}

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/

function respond(deps: ProvisionDeps, status: number, body: unknown): Response {
  return new Response(body === null ? null : JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Access-Control-Allow-Origin': deps.allowedOrigin,
      'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
      'Access-Control-Allow-Methods': 'POST, OPTIONS',
      Vary: 'Origin',
    },
  })
}

interface ParsedInput {
  email: string
  fullName: string
  role: StaffRole
  zoneId: number | null
}

function parseInput(raw: unknown): ParsedInput | null {
  if (typeof raw !== 'object' || raw === null) return null
  const input = raw as Record<string, unknown>

  const email = typeof input.email === 'string' ? input.email.trim().toLowerCase() : ''
  const fullName = typeof input.fullName === 'string' ? input.fullName.trim() : ''
  if (!EMAIL_PATTERN.test(email) || email.length > 254) return null
  if (fullName.length < 1 || fullName.length > 100) return null

  if (input.role === 'hq_admin') {
    // HQ administrators are global: a zone must not be supplied.
    if (input.zoneId !== undefined && input.zoneId !== null) return null
    return { email, fullName, role: 'hq_admin', zoneId: null }
  }
  if (input.role === 'zone_staff') {
    if (typeof input.zoneId !== 'number' || !Number.isInteger(input.zoneId) || input.zoneId < 1) return null
    return { email, fullName, role: 'zone_staff', zoneId: input.zoneId }
  }
  return null
}

export async function handleProvision(req: Request, deps: ProvisionDeps): Promise<Response> {
  if (req.method === 'OPTIONS') return respond(deps, 204, null)
  if (req.method !== 'POST') return respond(deps, 405, { error: 'method_not_allowed' })

  const header = req.headers.get('Authorization') ?? ''
  const jwt = header.startsWith('Bearer ') ? header.slice(7).trim() : ''
  if (!jwt) return respond(deps, 401, { error: 'unauthorized' })

  const callerId = await deps.getCallerId(jwt)
  if (!callerId) return respond(deps, 401, { error: 'unauthorized' })

  // Authorization comes from the database profile only, never from request or JWT metadata.
  if ((await deps.getRole(callerId)) !== 'hq_admin') return respond(deps, 403, { error: 'forbidden' })

  let raw: unknown
  try {
    raw = await req.json()
  } catch {
    return respond(deps, 400, { error: 'invalid_input' })
  }
  const input = parseInput(raw)
  if (!input) return respond(deps, 400, { error: 'invalid_input' })

  if (input.zoneId !== null && !(await deps.zoneExists(input.zoneId))) {
    return respond(deps, 400, { error: 'invalid_input' })
  }

  const invited = await deps.inviteUser(input.email)
  if ('error' in invited) {
    return invited.error === 'exists' ? respond(deps, 409, { error: 'already_exists' }) : respond(deps, 502, { error: 'failed' })
  }

  const created = await deps.createProfile({
    userId: invited.userId,
    fullName: input.fullName,
    role: input.role,
    zoneId: input.zoneId,
    actorId: callerId,
  })
  if (!created) {
    // Do not leave an auth user without a profile behind.
    await deps.deleteUser(invited.userId)
    return respond(deps, 500, { error: 'failed' })
  }

  return respond(deps, 201, { userId: invited.userId })
}