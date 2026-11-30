import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { Zone } from '@/types/domain'
import type { RegistrationFormValues } from './schema'

export async function fetchZones(): Promise<Pick<Zone, 'id' | 'name'>[]> {
  const { data, error } = await supabase
    .from('zones')
    .select('id, name')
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

  constructor(kind: RegistrationSubmitError['kind']) {
    super(kind)
    this.kind = kind
  }
}

export async function submitRegistration(
  values: RegistrationFormValues,
): Promise<string | null> {
  if (!isSupabaseConfigured) {
    throw new RegistrationSubmitError('not-configured')
  }

  const { data, error } = await supabase.functions.invoke('register', {
    body: toRegistrationPayload(values),
  })

  if (!error) {
    return (data as { handbookToken?: string | null } | null)?.handbookToken ?? null
  }

  // supabase-js surfaces the HTTP status on the error's response context.
  const status =
    (error as { context?: { status?: number } }).context?.status ??
    (error as { status?: number }).status

  if (status === 422 || status === 413) {
    throw new RegistrationSubmitError('rejected')
  }
  if (!status) {
    // No status means the request never reached the server (network failure).
    throw new RegistrationSubmitError('network')
  }
  throw new RegistrationSubmitError('unknown')
}

export function submitErrorMessage(error: unknown): string {
  const kind =
    error instanceof RegistrationSubmitError ? error.kind : 'unknown'

  switch (kind) {
    case 'not-configured':
      return 'Registration is not available right now. Please try again later.'

    case 'rejected':
      return 'Some of your details were not accepted. Please check the form and try again.'

    case 'network':
      return 'We could not reach the server. Check your connection and try again.'

    default:
      return 'Something went wrong and your registration was not saved. Please try again.'
  }
}