import { supabase } from '@/lib/supabase'

// Row Level Security limits these to the signed-in staff member's zone.

export async function fetchDelegatePayment(registrationId: string) {
  const registration = await supabase
    .from('registrations')
    .select('payment_submission_id, payment_confirmed_at')
    .eq('id', registrationId)
    .maybeSingle()
  if (registration.error) throw registration.error

  const confirmedAt = registration.data?.payment_confirmed_at ?? null
  const submissionId = registration.data?.payment_submission_id
  if (!submissionId) return { confirmedAt, submission: null, fee: null }

  const [submission, line] = await Promise.all([
    supabase
      .from('payment_submissions')
      .select('status, reference, created_at, confirmed_at, correction_note')
      .eq('id', submissionId)
      .maybeSingle(),
    supabase
      .from('payment_submission_participants')
      .select('fee_amount')
      .eq('submission_id', submissionId)
      .eq('registration_id', registrationId)
      .order('created_at', { ascending: false })
      .limit(1),
  ])
  if (submission.error) throw submission.error
  if (line.error) throw line.error
  return { confirmedAt, submission: submission.data, fee: line.data[0]?.fee_amount ?? null }
}

export async function fetchKingsPassHistory(registrationId: string) {
  const { data, error } = await supabase
    .from('kingspass_status_history')
    .select('id, new_status, note, created_at')
    .eq('registration_id', registrationId)
    .order('created_at', { ascending: false })
  if (error) throw error
  return data
}
