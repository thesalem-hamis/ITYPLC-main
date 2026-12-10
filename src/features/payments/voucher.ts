/**
 * Voucher accounting (shared by the zone and HQ dashboards).
 *
 *   allocated = Espees HQ has issued to the zone (zone_registration_capacity
 *               .approved_spaces — credited both when HQ issues Espees directly
 *               and when HQ confirms a voucher top-up and sets how many Espees
 *               it buys; falls back to confirmed top-up amounts if the capacity
 *               overview is unavailable)
 *   committed = Σ expected_amount of submissions still PENDING HQ review
 *   consumed  = Σ expected_amount of submissions HQ has CONFIRMED
 *   available = allocated − committed − consumed
 *
 * Everything is derived from rows that already exist, and only HQ can move a
 * row into a confirmed state (RLS + the payment-workflow edge function), so a
 * zone can never raise its own balance or mark its own delegates as paid.
 * Sums run in integer cents to avoid floating point drift.
 */

export interface VoucherPaymentRow {
  zone_id: string
  status: string
  amount_received: number | string
}

export interface VoucherSubmissionRow {
  zone_id: string
  status: string
  expected_amount: number | string
  correction_requested_at: string | null
}

export interface VoucherSummary {
  zoneId: string
  allocated: number
  committed: number
  consumed: number
  /** May be negative when legacy submissions exceed confirmed allocations. */
  available: number
  pendingCount: number
  /** Subset of pendingCount that HQ sent back for correction. */
  correctionCount: number
  confirmedCount: number
  overcommitted: boolean
  /** available / allocated, clamped to 0..1, for progress bars. */
  remainingRatio: number
}

interface Accumulator {
  allocated: number
  /** HQ-issued Espees in cents (approved_spaces), when known; overrides allocated. */
  issued: number | null
  committed: number
  consumed: number
  pending: number
  correction: number
  confirmed: number
}

const toCents = (value: number | string | null | undefined): number => {
  const parsed = Number(value)
  return Number.isFinite(parsed) ? Math.round(parsed * 100) : 0
}

const blank = (): Accumulator => ({ allocated: 0, issued: null, committed: 0, consumed: 0, pending: 0, correction: 0, confirmed: 0 })

function finish(zoneId: string, a: Accumulator): VoucherSummary {
  const allocatedCents = a.issued ?? a.allocated
  const allocated = allocatedCents / 100
  const available = (allocatedCents - a.committed - a.consumed) / 100
  return {
    zoneId,
    allocated,
    committed: a.committed / 100,
    consumed: a.consumed / 100,
    available,
    pendingCount: a.pending,
    correctionCount: a.correction,
    confirmedCount: a.confirmed,
    overcommitted: available < 0,
    remainingRatio: allocated > 0 ? Math.min(Math.max(available / allocated, 0), 1) : 0,
  }
}

export function emptyVoucher(zoneId: string): VoucherSummary {
  return finish(zoneId, blank())
}

export function buildVoucherSummaries(
  payments: VoucherPaymentRow[],
  submissions: VoucherSubmissionRow[],
  /** HQ-issued Espees per zone (approved_spaces). When present, this is the allocated balance. */
  issuedByZone?: Record<string, number | string>,
): Record<string, VoucherSummary> {
  const byZone = new Map<string, Accumulator>()
  const bucket = (zoneId: string) => {
    let acc = byZone.get(zoneId)
    if (!acc) byZone.set(zoneId, (acc = blank()))
    return acc
  }

  for (const [zoneId, spaces] of Object.entries(issuedByZone ?? {})) {
    bucket(zoneId).issued = toCents(spaces)
  }
  for (const payment of payments) {
    if (payment.status === 'confirmed') bucket(payment.zone_id).allocated += toCents(payment.amount_received)
  }
  for (const submission of submissions) {
    const acc = bucket(submission.zone_id)
    const value = toCents(submission.expected_amount)
    if (submission.status === 'pending') {
      acc.committed += value
      acc.pending += 1
      if (submission.correction_requested_at) acc.correction += 1
    } else if (submission.status === 'confirmed') {
      acc.consumed += value
      acc.confirmed += 1
    }
  }

  return Object.fromEntries([...byZone].map(([zoneId, acc]) => [zoneId, finish(zoneId, acc)]))
}

/** HQ roll-up across zones. */
export function totalVoucher(summaries: Record<string, VoucherSummary>): VoucherSummary {
  const acc = blank()
  for (const s of Object.values(summaries)) {
    acc.allocated += toCents(s.allocated)
    acc.committed += toCents(s.committed)
    acc.consumed += toCents(s.consumed)
    acc.pending += s.pendingCount
    acc.correction += s.correctionCount
    acc.confirmed += s.confirmedCount
  }
  return finish('all', acc)
}

/**
 * Does a batch fit inside the zone's available voucher?
 * `releasing` is the value of a submission being revised: it is already
 * counted as committed, so it is handed back before the check.
 */
export function checkBatchAgainstVoucher(voucher: VoucherSummary, batchTotal: number, releasing = 0) {
  const availableForBatch = voucher.available + releasing
  const shortfall = Math.max(Math.round((batchTotal - availableForBatch) * 100) / 100, 0)
  return { availableForBatch, shortfall, fits: shortfall === 0 }
}

export function formatEspees(value: number): string {
  return `${value.toLocaleString(undefined, { maximumFractionDigits: 2 })} Espees`
}
