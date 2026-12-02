import { supabase } from '@/lib/supabase'

function requireData<T>(data: T | null, error: unknown): T {
  if (error || data == null) {
    throw new Error('The request could not be completed. Please try again.')
  }
  return data
}

/** Exchange a participant handbook token for a short-lived signed PDF URL. */
export async function requestHandbookUrl(token: string): Promise<string> {
  const { data, error } = await supabase.functions.invoke('handbook-download', {
    body: { token },
  })
  if (error) {
    const context = (error as { context?: Response }).context
    if (context && typeof context.json === 'function') {
      try {
        const payload = (await context.json()) as { error?: string }
        if (payload?.error) throw new Error(payload.error)
      } catch (err) {
        if (err instanceof Error && err.message) throw err
      }
    }
    throw new Error('Could not prepare the handbook download.')
  }
  const url = (data as { url?: string } | null)?.url
  if (!url) throw new Error('Could not prepare the handbook download.')
  return url
}

export interface BookFilter {
  zoneId?: string
  status?: string
  paymentStatus?: string
}

/** Generate a Participant Registration Book PDF (role/zone scoped server-side). */
export async function generateParticipantBook(
  filter: BookFilter,
): Promise<{ url: string; total: number; scope: string }> {
  const { data, error } = await supabase.functions.invoke('participant-book', {
    body: filter,
  })
  if (error) throw error
  return requireData(data as { url: string; total: number; scope: string } | null, error)
}

/** Generate a KingsPass-compatible CSV (paid participants only, role/zone scoped). */
export async function exportKingsPass(
  filter: BookFilter,
): Promise<{ url: string; total: number }> {
  const { data, error } = await supabase.functions.invoke('kings-pass-export', {
    body: filter,
  })
  if (error) throw error
  return requireData(data as { url: string; total: number } | null, error)
}