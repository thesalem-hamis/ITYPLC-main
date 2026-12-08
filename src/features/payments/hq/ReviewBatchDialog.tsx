import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, FileCheck2, LoaderCircle, ShieldCheck } from 'lucide-react'
import { useState } from 'react'

import { cn } from '@/lib/utils'
import { createEvidenceLink, fetchSubmissionParticipants, runPaymentWorkflow } from '../api'
import { PaymentDialog } from '../PaymentDialog'
import { formatEspees } from '../voucher'
import { btnMd, btnOutline, btnPrimary, btnSm } from './buttonStyles'
import { EspeesAmount } from './EspeesAmount'
import { formatDate, formatTime, refreshPaymentData, type PendingBatch } from './hqPaymentsData'

interface Props {
  item: PendingBatch
  zoneName: string
  onClose: () => void
  onDone: (message: string) => void
}

/**
 * HQ's checklist before a delegate batch is approved: open the proof, match the amount,
 * tick the verification box. Only then can the payment be confirmed and tickets issued.
 */
export function ReviewBatchDialog({ item, zoneName, onClose, onDone }: Props) {
  const queryClient = useQueryClient()
  const [verified, setVerified] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const { submission } = item

  const participants = useQuery({ queryKey: ['admin-payment-participants', item.id], queryFn: () => fetchSubmissionParticipants(item.id) })
  const evidence = useQuery({
    queryKey: ['payment-evidence-link', submission.evidence_path],
    queryFn: () => createEvidenceLink(submission.evidence_path),
    enabled: Boolean(submission.evidence_path),
    staleTime: 8 * 60 * 1000,
  })

  const mismatch = item.received !== item.expected
  const ready = verified && Boolean(evidence.data) && !mismatch && !item.awaitingCorrection && Boolean(participants.data?.length)

  const confirm = useMutation({
    mutationFn: () => {
      if (mismatch) throw new Error('The received amount must exactly match the expected total.')
      if (item.awaitingCorrection) throw new Error('Wait for the Zone Manager to resubmit the corrected payment evidence.')
      if (!verified) throw new Error('Confirm that you independently verified the payment evidence.')
      if (!evidence.data) throw new Error('The payment evidence is not available to review.')
      return runPaymentWorkflow('confirm', { submissionId: item.id, evidenceVerified: true })
    },
    onSuccess: async (result) => {
      onDone(
        result.emailFailures
          ? `Payment confirmed. ${result.emailFailures} participant confirmation email(s) need to be retried.`
          : 'Payment confirmed. Participant confirmation emails and QR tickets have been issued.',
      )
      await refreshPaymentData(queryClient)
      onClose()
    },
    onError: (e) => setError(e instanceof Error ? e.message : 'Payment confirmation failed.'),
  })

  return (
    <PaymentDialog
      open
      onOpenChange={(open) => {
        if (!open && !confirm.isPending) onClose()
      }}
      title={`${zoneName} payment`}
      description={`Submitted ${formatDate(item.at)} • ${formatTime(item.at)}`}
    >
      <div className="grid gap-4">
        <dl className="grid grid-cols-3 gap-2.5">
          {[
            ['Delegates', participants.data ? String(participants.data.length) : '—'],
            ['Expected', <EspeesAmount key="expected" value={item.expected} />],
            ['Received', <EspeesAmount key="received" value={item.received} />],
          ].map(([label, value]) => (
            <div key={String(label)} className="rounded-xl bg-muted/40 p-3">
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className="mt-1 text-sm font-bold tabular-nums sm:text-base">{value}</dd>
            </div>
          ))}
        </dl>

        {item.reference ? <p className="text-sm"><span className="font-semibold">Reference:</span> {item.reference}</p> : null}

        {evidence.isError ? <p role="alert" className="text-sm text-destructive">The payment evidence link could not be created.</p> : null}
        {evidence.data ? (
          <a href={evidence.data} target="_blank" rel="noreferrer" className={cn(btnOutline, btnSm, 'w-fit')}>
            <FileCheck2 aria-hidden className="size-4" />
            Open payment evidence
          </a>
        ) : evidence.isPending ? <p className="text-sm text-muted-foreground">Preparing the evidence link…</p> : null}

        {participants.isError ? <p role="alert" className="text-sm text-destructive">Delegate details could not be loaded.</p> : null}
        {participants.isPending ? <p className="text-sm text-muted-foreground">Loading delegates…</p> : null}
        {participants.data ? (
          <div className="max-h-60 overflow-auto rounded-xl border border-border">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-muted text-xs text-slate-700">
                <tr><th scope="col" className="px-3 py-2.5 font-semibold">Delegate</th><th scope="col" className="px-3 py-2.5 font-semibold">Designation</th><th scope="col" className="px-3 py-2.5 text-right font-semibold">Fee</th></tr>
              </thead>
              <tbody className="divide-y divide-border">
                {participants.data.map((person) => (
                  <tr key={person.id}>
                    <td className="px-3 py-2.5 font-medium">{person.title} {person.first_name} {person.surname}</td>
                    <td className="px-3 py-2.5 text-muted-foreground">{person.designation}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{person.fee_amount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}

        {mismatch ? (
          <p role="alert" className="flex gap-2 rounded-xl border border-amber-700/20 bg-amber-50 p-3 text-sm text-amber-900">
            <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
            Received {formatEspees(item.received)}; expected {formatEspees(item.expected)}. Return it to the zone to correct.
          </p>
        ) : (
          <p className="flex gap-2 rounded-xl border border-emerald-700/20 bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0" />
            The submitted amount matches the total for all selected delegates.
          </p>
        )}

        <label className="flex items-start gap-3 text-sm">
          <input type="checkbox" className="mt-0.5 size-4 accent-primary" checked={verified} onChange={(event) => setVerified(event.target.checked)} />
          <span>I independently checked the submitted proof against the organisation’s account and confirm the amount was received.</span>
        </label>

        {error ? <p role="alert" className="text-sm font-medium text-destructive">{error}</p> : null}

        <div className="flex flex-wrap justify-end gap-2.5">
          <button type="button" disabled={confirm.isPending} onClick={onClose} className={cn(btnOutline, btnMd)}>
            Cancel
          </button>
          <button
            type="button"
            disabled={!ready || confirm.isPending}
            onClick={() => { setError(null); confirm.mutate() }}
            className={cn(btnPrimary, btnMd)}
          >
            {confirm.isPending ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <ShieldCheck aria-hidden className="size-4" />}
            Confirm payment and issue tickets
          </button>
        </div>
      </div>
    </PaymentDialog>
  )
}
