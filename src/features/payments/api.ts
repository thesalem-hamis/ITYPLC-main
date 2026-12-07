import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

export type PaymentSubmission = Database['public']['Tables']['payment_submissions']['Row']

export type PaymentParticipant = Pick<
  Database['public']['Tables']['registrations']['Row'],
  | 'id'
  | 'first_name'
  | 'surname'
  | 'title'
  | 'designation'
  | 'registration_status'
  | 'payment_status'
  | 'payment_submission_id'
  | 'payment_confirmed_at'
  | 'email'
  | 'guardian_email'
>

export interface SubmissionParticipant extends PaymentParticipant {
  fee_amount: number
}

export interface PaymentWorkflowResult {
  ok: boolean
  submissionId?: string
  expectedAmount?: number
  participantCount?: number
  emailFailures?: number
  message?: string
}

const REGISTRATION_FIELDS =
  'id, first_name, surname, title, designation, registration_status, payment_status, payment_submission_id, payment_confirmed_at, email, guardian_email'

export async function fetchZonePaymentParticipants(submissionId?: string): Promise<PaymentParticipant[]> {
  const rows: PaymentParticipant[] = []
  for (let from = 0; ; from += 1000) {
    let query = supabase
      .from('registrations')
      .select(REGISTRATION_FIELDS)
      .eq('registration_status', 'registered')
      .order('surname')
      .order('first_name')
      .range(from, from + 999)

    const pointerMatches = submissionId
      ? [',payment_submission_id.is.null', `,payment_submission_id.eq.${submissionId}`]
      : [',payment_submission_id.is.null']
    const eligibleConditions = pointerMatches.flatMap((pointer) => [
      `and(payment_status.eq.unpaid${pointer})`,
      `and(payment_status.eq.paid,payment_confirmed_at.is.null${pointer})`,
    ])
    query = query.or(eligibleConditions.join(','))

    const { data, error } = await query
    if (error) throw error
    rows.push(...data)
    if (data.length < 1000) return rows
  }
}

export async function fetchPaymentSubmissions(pendingOnly = false): Promise<PaymentSubmission[]> {
  let query = supabase.from('payment_submissions').select('*').order('created_at', { ascending: false })
  if (pendingOnly) query = query.eq('status', 'pending')
  const { data, error } = await query
  if (error) throw error
  return data
}

export async function fetchEmailRetrySubmissions(): Promise<PaymentSubmission[]> {
  const { data: failedParticipants, error: participantError } = await supabase
    .from('payment_submission_participants')
    .select('submission_id, is_active, submitted_email_error, confirmed_email_error')
    .or('submitted_email_error.not.is.null,confirmed_email_error.not.is.null')
  if (participantError) throw participantError

  const submissionIds = [...new Set(failedParticipants.map((item) => item.submission_id))]
  if (!submissionIds.length) return []

  const { data: submissions, error } = await supabase
    .from('payment_submissions')
    .select('id, status, zone_id, amount_received, expected_amount, reference, evidence_path, correction_note, correction_requested_at, confirmed_by, confirmed_at, submitted_by, created_at, updated_at')
    .in('id', submissionIds)
    .order('created_at', { ascending: false })
  if (error) throw error

  const statusById = new Map(submissions.map((submission) => [submission.id, submission.status]))
  const retryIds = new Set(
    failedParticipants
      .filter((participant) => {
        const status = statusById.get(participant.submission_id)
        return status === 'pending'
          ? participant.is_active && participant.submitted_email_error !== null
          : status === 'confirmed' && participant.confirmed_email_error !== null
      })
      .map((participant) => participant.submission_id),
  )
  return submissions.filter((submission) => retryIds.has(submission.id))
}

export async function fetchSubmissionParticipants(submissionId: string): Promise<SubmissionParticipant[]> {
  const { data: items, error: itemError } = await supabase
    .from('payment_submission_participants')
    .select('registration_id, fee_amount')
    .eq('submission_id', submissionId)
    .eq('is_active', true)
  if (itemError) throw itemError
  if (!items.length) return []

  const { data: registrations, error: registrationError } = await supabase
    .from('registrations')
    .select(REGISTRATION_FIELDS)
    .in('id', items.map((item) => item.registration_id))
  if (registrationError) throw registrationError

  const registrationsById = new Map(registrations.map((registration) => [registration.id, registration]))
  return items.map((item) => {
    const registration = registrationsById.get(item.registration_id)
    if (!registration) throw new Error('A participant in this payment submission could not be loaded.')
    return { ...registration, fee_amount: item.fee_amount }
  })
}

export async function uploadPaymentEvidence(zoneId: string, file: File): Promise<string> {
  const allowedTypes = new Set(['application/pdf', 'image/jpeg', 'image/png'])
  if (!allowedTypes.has(file.type)) throw new Error('Upload a PDF, JPEG, or PNG payment proof.')
  if (file.size === 0 || file.size > 10 * 1024 * 1024) throw new Error('Payment proof must be 10 MB or smaller.')

  const fileName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(-80) || 'payment-proof'
  const path = `${zoneId}/${crypto.randomUUID()}-${fileName}`
  const { error } = await supabase.storage.from('payment-evidence').upload(path, file, {
    contentType: file.type,
    upsert: false,
  })
  if (error) throw error
  return path
}

export async function updateParticipantEmail(registrationId: string, email: string): Promise<void> {
  const normalizedEmail = email.trim()
  if (normalizedEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error('Enter a valid email address.')
  }
  const { data, error } = await supabase
    .from('registrations')
    .update({ email: normalizedEmail })
    .eq('id', registrationId)
    .select('id')
  if (error) throw error
  if (!data.length) throw new Error('The participant email could not be updated.')
}

export async function createEvidenceLink(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from('payment-evidence').createSignedUrl(path, 10 * 60)
  if (error) throw error
  return data.signedUrl
}

export async function runPaymentWorkflow(
  action: string,
  payload: Record<string, unknown> = {},
): Promise<PaymentWorkflowResult> {
  const { data, error } = await supabase.functions.invoke<PaymentWorkflowResult>('payment-workflow', {
    body: { action, ...payload },
  })
  if (error) {
    const response = error.context
    if (response instanceof Response) {
      const body = await response.clone().json().catch(() => null) as { message?: unknown } | null
      if (typeof body?.message === 'string') throw new Error(body.message)
    }
    throw error
  }
  if (!data?.ok) throw new Error(data?.message || 'The payment request could not be completed.')
  return data
}

export async function submitZoneRegistrationPayment(input: {
  zoneId: string
  submittedBy: string
  amountReceived: number
  reference?: string
  evidencePath?: string
}) {
  const { data, error } = await supabase
    .from('zone_registration_payments')
    .insert({
      zone_id: input.zoneId,
      submitted_by: input.submittedBy,
      amount_received: input.amountReceived,
      reference: input.reference?.trim() || null,
      evidence_path: input.evidencePath || null,
    })
    .select('id')
    .single()
  if (error) throw error
  return data.id
}

export async function confirmZoneRegistrationPayment(
  actorId: string,
  paymentId: string,
  allocatedSpaces: number,
) {
  const { data, error } = await supabase.rpc('confirm_zone_registration_payment', {
    p_actor_id: actorId,
    p_payment_id: paymentId,
    p_allocated_spaces: allocatedSpaces,
  })
  if (error) throw error
  return data
}

export async function verifyTicket(token: string): Promise<{
  valid: boolean
  name?: string
  zone?: string
  issuedAt?: string
}> {
  const { data, error } = await supabase.functions.invoke<{
    ok: boolean
    valid?: boolean
    name?: string
    zone?: string
    issuedAt?: string
    message?: string
  }>('payment-workflow', { body: { action: 'verify-ticket', token } })
  if (error) {
    const response = error.context
    if (response instanceof Response) {
      const body = await response.clone().json().catch(() => null) as { message?: unknown } | null
      if (typeof body?.message === 'string') throw new Error(body.message)
    }
    throw error
  }
  if (!data?.ok) throw new Error(data?.message || 'Ticket verification is unavailable.')
  return {
    valid: data.valid === true,
    name: data.name,
    zone: data.zone,
    issuedAt: data.issuedAt,
  }
}

