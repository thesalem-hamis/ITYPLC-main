import { useQuery } from '@tanstack/react-query'

import { fetchZoneAllocations } from '@/features/allocations/api'
import { supabase } from '@/lib/supabase'

import {
  buildVoucherSummaries,
  emptyVoucher,
  type VoucherPaymentRow,
  type VoucherSubmissionRow,
  type VoucherSummary,
} from './voucher'

/** Invalidate this prefix after any payment, confirmation or top-up. */
export const VOUCHER_QUERY_KEY = ['voucher-ledger'] as const

const PAGE = 1000

async function fetchConfirmedZonePayments(zoneId?: string): Promise<VoucherPaymentRow[]> {
  const rows: VoucherPaymentRow[] = []
  for (let from = 0; ; from += PAGE) {
    let query = supabase
      .from('zone_registration_payments')
      .select('zone_id, status, amount_received')
      .eq('status', 'confirmed')
      .order('id')
      .range(from, from + PAGE - 1)
    if (zoneId) query = query.eq('zone_id', zoneId)
    const { data, error } = await query
    if (error) throw error
    rows.push(...data)
    if (data.length < PAGE) return rows
  }
}

async function fetchVoucherSubmissions(zoneId?: string): Promise<VoucherSubmissionRow[]> {
  const rows: VoucherSubmissionRow[] = []
  for (let from = 0; ; from += PAGE) {
    let query = supabase
      .from('payment_submissions')
      .select('zone_id, status, expected_amount, correction_requested_at')
      .order('id')
      .range(from, from + PAGE - 1)
    if (zoneId) query = query.eq('zone_id', zoneId)
    const { data, error } = await query
    if (error) throw error
    rows.push(...data)
    if (data.length < PAGE) return rows
  }
}

/** Voucher summaries keyed by zone id. RLS scopes a zone user to their own zone; HQ sees all. */
export function useVoucherLedger(zoneId?: string, enabled = true) {
  return useQuery({
    queryKey: [...VOUCHER_QUERY_KEY, zoneId ?? 'all'],
    enabled,
    staleTime: 15_000,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const [issuedResult, submissions] = await Promise.all([
        // Everything HQ has issued to the zone (direct issues + confirmed top-ups)
        // lands in approved_spaces; that is the allocated voucher balance.
        fetchZoneAllocations()
          .then((rows) => Object.fromEntries(
            rows
              .filter((row) => !zoneId || row.zone_id === zoneId)
              .map((row) => [row.zone_id, row.approved_spaces]),
          ) as Record<string, number>)
          .catch(() => undefined),
        fetchVoucherSubmissions(zoneId),
      ])
      const payments = issuedResult ? [] : await fetchConfirmedZonePayments(zoneId)
      return buildVoucherSummaries(payments, submissions, issuedResult)
    },
  })
}

/** One zone's voucher. Returns an all-zero summary for a zone with no activity yet. */
export function useZoneVoucher(zoneId: string | null | undefined) {
  const ledger = useVoucherLedger(zoneId ?? undefined, Boolean(zoneId))
  const voucher: VoucherSummary | undefined = zoneId && ledger.data ? ledger.data[zoneId] ?? emptyVoucher(zoneId) : undefined
  return { voucher, isPending: ledger.isPending, isError: ledger.isError, refetch: ledger.refetch }
}
