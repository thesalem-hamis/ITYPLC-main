
import { isSupabaseConfigured, supabase } from '@/lib/supabase'

/** Calls an Edge Function and surfaces the server's own error message. */
async function invoke<T>(
  name: string,
  body: Record<string, unknown>,
): Promise<T> {
  if (!isSupabaseConfigured) {
    throw new Error('This service is not available right now.')
  }

  const { data, error } = await supabase.functions.invoke(name, { body })

  if (!error) return data as T

  const response = (error as { context?: Response }).context

  const payload =
    response && typeof response.json === 'function'
      ? ((await response.json().catch(() => null)) as {
          message?: string
        } | null)
      : null

  throw new Error(
    payload?.message ??
      'We could not reach the server. Check your connection and try again.',
  )
}

export const registerOffline = (body: Record<string, unknown>) =>
  invoke<{ handbookToken?: string | null }>('register-offline', body)

/** A delegate returned by the offline attendance lookup. */
export interface OfflineDelegate {
  id: string
  title: string | null
  first_name: string
  surname: string
  designation: string | null
  zone_name: string
  paid: boolean
  confirmed_at: string | null
  already_confirmed: boolean
}

/** Credentials used to identify a registered delegate. */
export interface DelegateCredentials {
  fullName: string
  phone: string
  zoneId: string
}

/** Find a delegate using their full name, phone number and zone. */
export const findDelegate = (credentials: DelegateCredentials) =>
  invoke<{ results: OfflineDelegate[] }>(
    'offline-confirmation',
    {
      action: 'find',
      ...credentials,
    },
  )

/** Permanently confirm attendance for a paid delegate. */
export const confirmDelegate = (
  credentials: DelegateCredentials,
  registrationId: string,
) =>
  invoke<{
    ok: boolean
    confirmedAt: string
    alreadyConfirmed: boolean
  }>(
    'offline-confirmation',
    {
      action: 'confirm',
      ...credentials,
      registrationId,
    },
  )
