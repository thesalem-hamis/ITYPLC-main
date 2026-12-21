import type { QueryClient } from '@tanstack/react-query'

import { COUNTS_QUERY_KEY } from '@/features/dashboard/api'
import { supabase } from '@/lib/supabase'
import type { PaymentSubmission } from '../api'

export async function fetchZoneNames(): Promise<Map<string, string>> {
  const { data, error } = await supabase.from('zones').select('id, name').order('name')
  if (error) throw error
  return new Map(data.map((zone) => [zone.id, zone.name]))
}

export async function fetchZonePayments() {
  const { data, error } = await supabase.from('zone_registration_payments').select('*').order('submitted_at', { ascending: false })
  if (error) throw error
  return data
}
export type ZonePaymentRow = Awaited<ReturnType<typeof fetchZonePayments>>[number]

/** Every Espee allocation HQ has issued, newest first. */
export async function fetchIssuedVouchers() {
  const { data, error } = await supabase
    .from('registration_allocations')
    .select('id, zone_id, allocated_spaces, status, reference, created_at')
    .order('created_at', { ascending: false })
    .limit(200)
  if (error) throw error
  return data
}
export type IssuedVoucher = Awaited<ReturnType<typeof fetchIssuedVouchers>>[number]

/** Payments HQ has approved so far: delegate batches plus zone top-ups. */
export async function fetchApprovedCount(): Promise<number> {
  const [batches, topUps] = await Promise.all([
    supabase.from('payment_submissions').select('id', { count: 'exact', head: true }).eq('status', 'confirmed'),
    supabase.from('zone_registration_payments').select('id', { count: 'exact', head: true }).eq('status', 'confirmed'),
  ])
  if (batches.error) throw batches.error
  if (topUps.error) throw topUps.error
  return (batches.count ?? 0) + (topUps.count ?? 0)
}

interface PendingBase {
  id: string
  zoneId: string
  received: number
  reference: string | null
  at: string
}
/** A delegate payment batch a zone submitted. HQ verifies the proof, then confirms. */
export interface PendingBatch extends PendingBase {
  kind: 'batch'
  expected: number
  /** HQ already asked the zone to fix something; waiting for the resubmission */
  awaitingCorrection: boolean
  submission: PaymentSubmission
}
/** A zone paying HQ for more Espees. HQ confirms the money, then issues the Espees. */
export interface PendingTopUp extends PendingBase {
  kind: 'topup'
  payment: ZonePaymentRow
}
export type PendingItem = PendingBatch | PendingTopUp

export function buildPending(submissions: PaymentSubmission[], zonePayments: ZonePaymentRow[]): PendingItem[] {
  const batches: PendingItem[] = submissions.map((submission) => ({
    kind: 'batch',
    id: submission.id,
    zoneId: submission.zone_id,
    received: Number(submission.amount_received),
    expected: Number(submission.expected_amount),
    reference: submission.reference,
    at: submission.created_at,
    awaitingCorrection: Boolean(submission.correction_requested_at),
    submission,
  }))
  const topUps: PendingItem[] = zonePayments
    .filter((payment) => payment.status === 'pending')
    .map((payment) => ({ kind: 'topup', id: payment.id, zoneId: payment.zone_id, received: Number(payment.amount_received), reference: payment.reference, at: payment.submitted_at, payment }))
  return [...batches, ...topUps].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))
}

export const formatDate = (iso: string) => new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
export const formatTime = (iso: string) => new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })

/** After any approval or issue: refresh everything that shows payments, balances or delegates. */
export function refreshPaymentData(queryClient: QueryClient): Promise<unknown> {
  const keys: readonly (readonly unknown[])[] = [
    ['admin-payment-submissions'],
    ['admin-payment-email-retries'],
    ['zone-registration-payments'],
    ['issued-vouchers'],
    ['payments-approved-count'],
    ['zone-allocations'],
    ['admin-dashboard'],
    ['hq-dashboard'],
    ['participants'],
    ['voucher-ledger'],
    ['zone-registration-capacity'],
    ['kingspass-delegates'],
    COUNTS_QUERY_KEY,
  ]
  return Promise.all(keys.map((queryKey) => queryClient.invalidateQueries({ queryKey })))
}
