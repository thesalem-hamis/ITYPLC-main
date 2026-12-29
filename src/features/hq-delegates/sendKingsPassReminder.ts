import { supabase } from '@/lib/supabase'

export interface ReminderResult {
  ok: boolean
  total: number
  sent: number
  failed: number
  results?: Array<{
    registration_id: string
    status: string
    error?: string
  }>
}

export async function sendKingsPassReminder(registrationIds: string[]): Promise<ReminderResult> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) throw new Error('Not authenticated.')

  const res = await supabase.functions.invoke<ReminderResult>('send-kingspass-reminder', {
    body: registrationIds.length > 0 ? { registrationIds } : { sendAll: true },
  })

  if (res.error) throw new Error(res.error.message || 'Failed to send reminders.')
  if (!res.data?.ok) throw new Error('Failed to send reminders.')
  return res.data
}
