import { useQueries, useQuery } from '@tanstack/react-query'
import { AlertCircle, FileCheck2, FileText, History } from 'lucide-react'
import { useMemo, useState } from 'react'

import { supabase } from '@/lib/supabase'

import { fetchSubmissionParticipants, type PaymentSubmission } from './api'
import { PaymentDialog } from './PaymentDialog'
import { formatEspees } from './voucher'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const COLLAPSED_ROWS = 5

function statusOf(submission: PaymentSubmission) {
  if (submission.status === 'confirmed') return { label: 'Approved', chip: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300', dot: 'bg-emerald-500' }
  if (submission.correction_requested_at) return { label: 'Correction Requested', chip: 'bg-amber-500/10 text-amber-800 dark:text-amber-300', dot: 'bg-amber-500' }
  return { label: 'Approved', chip: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300', dot: 'bg-emerald-500' }
}

const formatDate = (iso: string) =>
  new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' })

function StatusChip({ submission }: { submission: PaymentSubmission }) {
  const status = statusOf(submission)
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${status.chip}`}>
      <span aria-hidden className={`size-1.5 rounded-full ${status.dot}`} />{status.label}
    </span>
  )
}

interface Props {
  submissions: PaymentSubmission[] | undefined
  loading: boolean
  failed: boolean
  onRevise: (submission: PaymentSubmission) => void
}

export function SubmissionHistory({ submissions, loading, failed, onRevise }: Props) {
  const [showAll, setShowAll] = useState(false)
  const [detail, setDetail] = useState<PaymentSubmission | null>(null)

  // PAY-001 is the zone's oldest submission; numbering is derived, nothing is stored.
  const numbered = useMemo(() => {
    const oldestFirst = [...(submissions ?? [])].sort((a, b) => a.created_at.localeCompare(b.created_at))
    const numbers = new Map(oldestFirst.map((item, index) => [item.id, `PAY-${String(index + 1).padStart(3, '0')}`]))
    return (submissions ?? []).map((item) => ({ submission: item, code: numbers.get(item.id) ?? '' }))
  }, [submissions])

  const visible = showAll ? numbered : numbered.slice(0, COLLAPSED_ROWS)

  const counts = useQueries({
    queries: visible.map(({ submission }) => ({
      queryKey: ['payment-submission-count', submission.id],
      staleTime: 60_000,
      queryFn: async () => {
        const { count, error } = await supabase
          .from('payment_submission_participants')
          .select('registration_id', { count: 'exact', head: true })
          .eq('submission_id', submission.id)
          .eq('is_active', true)
        if (error) throw error
        return count ?? 0
      },
    })),
  })

  return (
    <section className="overflow-hidden rounded-2xl border border-border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-primary/10 text-primary" aria-hidden><History className="size-4.5" /></span>
          <div>
            <h2 className="font-semibold">Submission History</h2>
            <p className="text-xs text-muted-foreground">Your past payment submissions and their status.</p>
          </div>
        </div>
        {numbered.length > COLLAPSED_ROWS ? (
          <button type="button" onClick={() => setShowAll((v) => !v)} className={`h-9 rounded-full border border-border px-4 text-xs font-semibold hover:bg-muted ${focusRing}`}>
            {showAll ? 'Show less' : 'View All History →'}
          </button>
        ) : null}
      </div>

      {failed ? <p role="alert" className="border-t border-border p-5 text-sm text-destructive">Payment history could not be loaded.</p> : null}
      {loading ? <p className="border-t border-border p-5 text-sm text-muted-foreground">Loading history…</p> : null}
      {submissions?.length === 0 ? <p className="border-t border-dashed border-border p-6 text-sm text-muted-foreground">No payment submissions yet.</p> : null}

      {visible.length > 0 ? (
        <div className="overflow-x-auto border-t border-border">
          <table className="w-full min-w-[46rem] text-left text-sm">
            <thead className="bg-primary/5 text-xs text-muted-foreground">
              <tr>
                {['Submission ID', 'Date Submitted', 'Participants', 'Expected Amount', 'Received', 'Status', 'Action'].map((heading) => (
                  <th key={heading} className="px-4 py-2.5 font-semibold">{heading}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {visible.map(({ submission, code }, index) => (
                <tr key={submission.id} className="hover:bg-muted/30">
                  <td className="px-4 py-3 text-xs font-semibold"><span className="inline-flex items-center gap-2"><FileText aria-hidden className="size-4 text-muted-foreground" />{code}</span></td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">{formatDate(submission.created_at)}</td>
                  <td className="px-4 py-3 text-xs tabular-nums">{counts[index]?.data ?? '—'}</td>
                  <td className="px-4 py-3 text-xs font-medium tabular-nums">{formatEspees(submission.expected_amount)}</td>
                  <td className="px-4 py-3 text-xs tabular-nums">{formatEspees(submission.amount_received)}</td>
                  <td className="px-4 py-3"><StatusChip submission={submission} /></td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <button type="button" onClick={() => setDetail(submission)} className={`h-8 rounded-full border border-border px-3 text-xs font-semibold hover:bg-muted ${focusRing}`}>View Details</button>
                      {submission.status === 'pending' && submission.correction_requested_at ? (
                        <button type="button" onClick={() => onRevise(submission)} className={`inline-flex h-8 items-center gap-1.5 rounded-full bg-amber-500/15 px-3 text-xs font-semibold text-amber-800 dark:text-amber-300 ${focusRing}`}>
                          <FileCheck2 aria-hidden className="size-3.5" />Revise
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}

      <SubmissionDetails submission={detail} code={numbered.find((item) => item.submission.id === detail?.id)?.code ?? ''} onClose={() => setDetail(null)} />
    </section>
  )
}

function SubmissionDetails({ submission, code, onClose }: { submission: PaymentSubmission | null; code: string; onClose: () => void }) {
  const participants = useQuery({
    queryKey: ['payment-submission-participants', submission?.id],
    enabled: Boolean(submission),
    queryFn: () => fetchSubmissionParticipants(submission!.id),
  })

  return (
    <PaymentDialog open={Boolean(submission)} onOpenChange={(open) => { if (!open) onClose() }} title={`Submission ${code}`} description={submission ? formatDate(submission.created_at) : undefined}>
      {submission ? (
        <div className="grid gap-4">
          <div className="flex flex-wrap items-center gap-3 text-sm">
            <StatusChip submission={submission} />
            <span className="font-semibold tabular-nums">{formatEspees(submission.amount_received)} received</span>
            <span className="text-muted-foreground tabular-nums">of {formatEspees(submission.expected_amount)} expected</span>
          </div>
          {submission.reference ? <p className="text-sm text-muted-foreground">Reference: {submission.reference}</p> : null}
          {submission.correction_note ? (
            <p className="flex items-start gap-2 rounded-xl bg-amber-500/10 p-3 text-sm text-amber-800 dark:text-amber-300"><AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />{submission.correction_note}</p>
          ) : null}
          <div>
            <h3 className="text-sm font-semibold">Participants</h3>
            {participants.isPending ? <p className="mt-2 text-sm text-muted-foreground">Loading…</p> : null}
            {participants.isError ? <p role="alert" className="mt-2 text-sm text-destructive">Participants could not be loaded.</p> : null}
            {participants.data ? (
              <ul className="mt-2 max-h-64 divide-y divide-border overflow-auto rounded-xl border border-border text-sm">
                {participants.data.map((person) => (
                  <li key={person.id} className="flex items-center justify-between gap-3 px-3 py-2">
                    <span className="truncate">{person.title} {person.first_name} {person.surname}<span className="ml-2 text-xs text-muted-foreground">{person.designation}</span></span>
                    <span className="shrink-0 tabular-nums">{person.fee_amount}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        </div>
      ) : null}
    </PaymentDialog>
  )
}
