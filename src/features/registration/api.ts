import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { Zone } from '@/types/domain'
import type { RegistrationFormValues } from './schema'

export async function fetchZones(): Promise<Pick<Zone, 'id' | 'name'>[]> {
  const { data, error } = await supabase
    .from('zones')
    .select('id, name')
    .eq('is_active', true)
    .order('name')

  if (error) throw error

  return data
}

// The browser never talks to the database directly for registration. It calls
// the `register` Edge Function, which validates, inserts with the service role
// and sends the Brevo confirmation email. This keeps the Brevo key server-side.
function toRegistrationPayload(values: RegistrationFormValues) {
  return {
    first_name: values.firstName.trim(),
    surname: values.surname.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),
    kingschat_username: values.kingschatUsername.trim().replace(/^@+/, ''),
    country: values.country.trim(),
    zone_id: values.zoneId,
    designation: values.designation,
    title: values.title,
    age_range: values.ageRange,
    guardian_email: values.guardianEmail?.trim() || null,
    guardian_phone: values.guardianPhone?.trim() || null,
    consent_acknowledged: values.consent,
    // Honeypot: real people never see or fill this field.
    website: values.website ?? '',
  }
}

export class RegistrationSubmitError extends Error {
  readonly kind: 'not-configured' | 'rejected' | 'network' | 'unknown'
  readonly serverMessage?: string

  constructor(kind: RegistrationSubmitError['kind'], serverMessage?: string) {
    super(serverMessage ?? kind)
    this.kind = kind
    this.serverMessage = serverMessage
  }
}

export interface RegistrationResult {
  handbookToken: string | null
  emailSent: boolean
  emailError?: string
}

export async function submitRegistration(
  values: RegistrationFormValues,
): Promise<RegistrationResult> {
  if (!isSupabaseConfigured) {
    throw new RegistrationSubmitError('not-configured')
  }

  const { data, error } = await supabase.functions.invoke('register', {
    body: toRegistrationPayload(values),
  })

  if (!error) {
    const payload = data as
      | { handbookToken?: string | null; emailSent?: boolean; emailError?: string }
      | null
    return {
      handbookToken: payload?.handbookToken ?? null,
      emailSent: Boolean(payload?.emailSent),
      emailError: payload?.emailError,
    }
  }

  // supabase-js surfaces the HTTP status on the error's response context.
  const context = (error as { context?: Response }).context
  const status = context?.status ?? (error as { status?: number }).status

  // Try to surface the server's own message (e.g. duplicate email / handle).
  let serverMessage: string | undefined
  if (context && typeof context.json === 'function') {
    try {
      const payload = (await context.json()) as { message?: string; error?: string; msg?: string; details?: string }
      serverMessage = payload?.message || payload?.error || payload?.msg || payload?.details
    } catch {
      // ignore body parse failures
    }
  }

  // Fallback: try reading the response body as text
  if (!serverMessage && context && typeof context.text === 'function') {
    try {
      const text = await context.text()
      if (text && text.trim()) serverMessage = text.trim()
    } catch {
      // ignore
    }
  }

  // Fallback: check the error object's own message
  if (!serverMessage && error instanceof Error && error.message) {
    serverMessage = error.message
  }

  if (status === 422 || status === 413) {
    throw new RegistrationSubmitError('rejected', serverMessage)
  }
  if (!status) {
    // No status means the request never reached the server (network failure).
    throw new RegistrationSubmitError('network')
  }
  throw new RegistrationSubmitError('unknown', serverMessage)
}

export function submitErrorMessage(error: unknown): string {
  if (error instanceof RegistrationSubmitError) {
    if (error.serverMessage) return error.serverMessage
    if (error instanceof Error && error.message && error.message !== error.kind) {
      return error.message
    }
  }

  if (error instanceof Error && error.message) {
    return error.message
  }

  const kind =
    error instanceof RegistrationSubmitError ? error.kind : 'unknown'

  switch (kind) {
    case 'not-configured':
      return 'Registration is not available right now. Please try again later.'

    case 'network':
      return 'We could not reach the server. Check your connection and try again.'

    default:
      return 'Something went wrong and your registration was not saved. Please try again.'
  }
}