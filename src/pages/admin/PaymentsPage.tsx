import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlertCircle, CheckCircle2, Download, FileCheck2, LoaderCircle, RotateCcw, ShieldCheck } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/router/paths'
import { PageContainer } from '@/components/shared/PageContainer'
import { allocateZoneSpaces, rejectZonePayment } from '@/features/allocations/api'
import { ParticipantsExplorer } from '@/features/participants/ParticipantsExplorer'
import {
  confirmZoneRegistrationPayment,
  createEvidenceLink,
  fetchEmailRetrySubmissions,
  fetchPaymentSubmissions,
  fetchSubmissionParticipants,
  runPaymentWorkflow,
} from '@/features/payments/api'
import { useAuth } from '@/lib/auth-context'
import { supabase } from '@/lib/supabase'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const fieldClass = 'min-h-11 w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'

export default function PaymentsPage() {
  const queryClient = useQueryClient()
  const { profile } = useAuth()
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [correctionReason, setCorrectionReason] = useState('')
  const [verified, setVerified] = useState(false)
  const [pageError, setPageError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [allocationByPayment, setAllocationByPayment] = useState<Record<string, string>>({})
  const [rejectionByPayment, setRejectionByPayment] = useState<Record<string, string>>({})
  const [allocZoneId, setAllocZoneId] = useState('')
  const [allocSpaces, setAllocSpaces] = useState('')
  const [allocReference, setAllocReference] = useState('')

  const submissions = useQuery({
    queryKey: ['admin-payment-submissions'],
    queryFn: () => fetchPaymentSubmissions(true),
  })
  const zones = useQuery({
    queryKey: ['payment-zone-names'],
    queryFn: async () => {
      const { data, error } = await supabase.from('zones').select('id, name').order('name')
      if (error) throw error
      return new Map(data.map((zone) => [zone.id, zone.name]))
    },
  })
  const emailRetries = useQuery({
    queryKey: ['admin-payment-email-retries'],
    queryFn: fetchEmailRetrySubmissions,
  })
  const zonePayments = useQuery({
    queryKey: ['zone-registration-payments'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('zone_registration_payments')
        .select('*')
        .order('submitted_at', { ascending: false })
      if (error) throw error
      return data
    },
  })

  const confirmZonePayment = useMutation({
    mutationFn: ({ paymentId, spaces }: { paymentId: string; spaces: number }) => {
      if (!profile?.id) throw new Error('Your administrator session is unavailable.')
      return confirmZoneRegistrationPayment(profile.id, paymentId, spaces)
    },
    onSuccess: async () => {
      setNotice('Zone payment confirmed and registration spaces allocated.')
      setPageError(null)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['zone-registration-payments'] }),
        queryClient.invalidateQueries({ queryKey: ['registration-counts'] }),
        queryClient.invalidateQueries({ queryKey: ['zone-registration-capacity'] }),
      ])
    },
    onError: (error) => setPageError(error instanceof Error ? error.message : 'The zone payment could not be confirmed.'),
  })

  const rejectZonePaymentMutation = useMutation({
    mutationFn: ({ paymentId, reason }: { paymentId: string; reason: string }) => {
      if (!profile?.id) throw new Error('Your administrator session is unavailable.')
      return rejectZonePayment(profile.id, paymentId, reason)
    },
    onSuccess: async () => {
      setNotice('Zone payment rejected. The zone has been notified to resubmit.')
      setPageError(null)
      setRejectionByPayment({})
      await queryClient.invalidateQueries({ queryKey: ['zone-registration-payments'] })
    },
    onError: (error) => setPageError(error instanceof Error ? error.message : 'The zone payment could not be rejected.'),
  })

  const allocateSpaces = useMutation({
    mutationFn: () => {
      if (!profile?.id) throw new Error('Your administrator session is unavailable.')
      const spaces = Number(allocSpaces)
      if (!Number.isInteger(spaces) || spaces <= 0) throw new Error('Enter a whole number of spaces greater than zero.')
      return allocateZoneSpaces(profile.id, allocZoneId, spaces, allocReference)
    },
    onSuccess: async () => {
      setNotice('Registration spaces approved and added to the zone allocation.')
      setPageError(null)
      setAllocSpaces('')
      setAllocReference('')
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['zone-allocations'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      ])
    },
    onError: (error) => setPageError(error instanceof Error ? error.message : 'The allocation could not be saved.'),
  })

  const activeId = selectedId && submissions.data?.some((row) => row.id === selectedId)
    ? selectedId
    : submissions.data?.[0]?.id ?? null
  const selectedSubmission = submissions.data?.find((row) => row.id === activeId) ?? null
  const participants = useQuery({
    queryKey: ['admin-payment-participants', activeId],
    queryFn: () => activeId ? fetchSubmissionParticipants(activeId) : Promise.resolve([]),
    enabled: Boolean(activeId),
  })
  const evidenceLink = useQuery({
    queryKey: ['payment-evidence-link', selectedSubmission?.evidence_path],
    queryFn: () => createEvidenceLink(selectedSubmission?.evidence_path ?? ''),
    enabled: Boolean(selectedSubmission?.evidence_path),
    staleTime: 8 * 60 * 1000,
  })

  const discrepancies = useMemo(() => {
    if (!selectedSubmission) return []
    return selectedSubmission.amount_received === selectedSubmission.expected_amount
      ? []
      : [`Received ${selectedSubmission.amount_received} Espees; expected ${selectedSubmission.expected_amount} Espees.`]
  }, [selectedSubmission])

  const correction = useMutation({
    mutationFn: () => {
      if (!activeId) throw new Error('Select a pending submission.')
      if (!correctionReason.trim()) throw new Error('Enter the correction required from the zone.')
      return runPaymentWorkflow('request-correction', {
        submissionId: activeId,
        reason: correctionReason.trim(),
      })
    },
    onSuccess: async (result) => {
      setCorrectionReason('')
      setVerified(false)
      setPageError(null)
      setNotice(result.emailFailures
        ? 'Correction requested, but the zone notification could not be sent. The payment remains pending.'
        : 'Correction requested. The payment remains pending.')
      await queryClient.invalidateQueries({ queryKey: ['admin-payment-submissions'] })
    },
    onError: (error) => setPageError(error instanceof Error ? error.message : 'The correction request failed.'),
  })

  const confirm = useMutation({
    mutationFn: () => {
      if (!activeId) throw new Error('Select a pending submission.')
      if (!selectedSubmission || discrepancies.length > 0) throw new Error('The received amount must exactly match the expected total.')
      if (selectedSubmission.correction_requested_at) throw new Error('Wait for the Zone Manager to resubmit the corrected payment evidence.')
      if (!verified) throw new Error('Confirm that you independently verified the payment evidence.')
      if (!evidenceLink.data) throw new Error('The payment evidence is not available to review.')
      return runPaymentWorkflow('confirm', { submissionId: activeId, evidenceVerified: true })
    },
    onSuccess: async (result) => {
      setPageError(null)
      setNotice(
        result.emailFailures
          ? `Payment confirmed. ${result.emailFailures} participant confirmation email(s) need to be retried.`
          : 'Payment confirmed. Participant confirmation emails and QR tickets have been issued.',
      )
      setVerified(false)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['admin-payment-submissions'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-payment-email-retries'] }),
        queryClient.invalidateQueries({ queryKey: ['participants'] }),
        queryClient.invalidateQueries({ queryKey: ['dashboard-counts'] }),
      ])
    },
    onError: (error) => setPageError(error instanceof Error ? error.message : 'Payment confirmation failed.'),
  })

  const retryEmails = useMutation({
    mutationFn: (submissionId: string) => {
      return runPaymentWorkflow('retry-emails', { submissionId })
    },
    onSuccess: async (result) => {
      setNotice(result.emailFailures ? `${result.emailFailures} notification(s) still could not be sent.` : 'All outstanding participant emails were sent.')
      setPageError(null)
      await queryClient.invalidateQueries({ queryKey: ['admin-payment-email-retries'] })
    },
    onError: (error) => setPageError(error instanceof Error ? error.message : 'Email retry failed.'),
  })

  return (
    <PageContainer className="grid gap-6 py-6 sm:py-10">
      <header>
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">Super Admin</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Payment verification</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          Reconcile each zone submission against its participant count and total fees. Only your final confirmation marks participants paid and issues their QR tickets.
        </p>
      </header>

      <section className="grid gap-3 rounded-2xl border border-border bg-white/80 p-5">
        <div>
          <h2 className="text-lg font-bold">Stage A · Approve registration spaces (Espees)</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Record the number of registration spaces approved for a zone. This only records the allocation; it does not generate files or mark delegates as paid.
          </p>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-[minmax(12rem,20rem)_minmax(8rem,12rem)_minmax(10rem,1fr)_auto] sm:items-end">
          <label className="grid gap-1.5 text-sm font-medium">
            Zone
            <select className={fieldClass} value={allocZoneId} onChange={(event) => setAllocZoneId(event.target.value)}>
              <option value="">Select a zone…</option>
              {zones.data
                ? Array.from(zones.data.entries()).map(([id, name]) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))
                : null}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Espees approved
            <input
              type="number"
              min="1"
              step="1"
              placeholder="e.g. 1000"
              value={allocSpaces}
              onChange={(event) => setAllocSpaces(event.target.value)}
              className={fieldClass}
            />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Reference (optional)
            <input
              maxLength={120}
              placeholder="e.g. payment receipt 1042"
              value={allocReference}
              onChange={(event) => setAllocReference(event.target.value)}
              className={fieldClass}
            />
          </label>
          <button
            type="button"
            disabled={allocateSpaces.isPending || !allocZoneId || !allocSpaces}
            onClick={() => allocateSpaces.mutate()}
            className={`inline-flex h-11 items-center justify-center rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50 ${focusRing}`}
          >
            {allocateSpaces.isPending ? 'Approving…' : 'Approve'}
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          Allocation limits are enforced during delegate payment confirmation. Duplicate references for the same zone are rejected.
        </p>
      </section>

      {notice ? <p role="status" className="rounded-2xl border border-emerald-600/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p> : null}
      {pageError ? <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{pageError}</p> : null}

      <section className="grid gap-3 rounded-2xl border border-border bg-white/80 p-4 sm:p-5">
        <div>
          <h2 className="text-lg font-bold">Zone registration payments</h2>
          <p className="mt-1 text-sm text-muted-foreground">Confirm money received, then allocate registration spaces to the zone.</p>
        </div>
        {zonePayments.isError ? <p role="alert" className="text-sm text-destructive">Zone payments could not be loaded.</p> : null}
        {zonePayments.isPending ? <p className="text-sm text-muted-foreground">Loading zone payments…</p> : null}
        {zonePayments.data?.length === 0 ? <p className="text-sm text-muted-foreground">No zone registration payments have been submitted.</p> : null}
        {zonePayments.data?.map((payment) => {
          const spaces = Number(allocationByPayment[payment.id] ?? '')
          return (
            <article key={payment.id} className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-[1fr_auto] sm:items-end">
              <div>
                <p className="font-semibold">{zones.data?.get(payment.zone_id) ?? 'Zone'} · {payment.amount_received} Espees</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {payment.reference ?? 'No payment reference'} · {new Date(payment.submitted_at).toLocaleString()} · {payment.status}
                </p>
              </div>
              {payment.status === 'pending' ? (
                <div className="flex flex-wrap items-end gap-2">
                  <label className="grid gap-1 text-xs font-medium">
                    Spaces
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={allocationByPayment[payment.id] ?? ''}
                      onChange={(event) => setAllocationByPayment((current) => ({ ...current, [payment.id]: event.target.value }))}
                      className={`${fieldClass} w-28`}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={confirmZonePayment.isPending || !Number.isInteger(spaces) || spaces <= 0}
                    onClick={() => confirmZonePayment.mutate({ paymentId: payment.id, spaces })}
                    className={`inline-flex h-11 items-center rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground disabled:opacity-50 ${focusRing}`}
                  >
                    Confirm & allocate
                  </button>
                  <label className="grid gap-1 text-xs font-medium">
                    Reject reason
                    <input
                      maxLength={500}
                      placeholder="What must the zone fix?"
                      value={rejectionByPayment[payment.id] ?? ''}
                      onChange={(event) => setRejectionByPayment((current) => ({ ...current, [payment.id]: event.target.value }))}
                      className={`${fieldClass} w-56`}
                    />
                  </label>
                  <button
                    type="button"
                    disabled={rejectZonePaymentMutation.isPending || !(rejectionByPayment[payment.id] ?? '').trim()}
                    onClick={() => rejectZonePaymentMutation.mutate({ paymentId: payment.id, reason: (rejectionByPayment[payment.id] ?? '').trim() })}
                    className={`inline-flex h-11 items-center rounded-full border border-destructive/40 px-4 text-sm font-semibold text-destructive hover:bg-destructive/5 disabled:opacity-50 ${focusRing}`}
                  >
                    Reject
                  </button>
                </div>
              ) : (
                <span className={`text-sm font-semibold ${payment.status === 'rejected' ? 'text-rose-700' : 'text-emerald-700'}`}>
                  {payment.status === 'rejected' ? 'Rejected' : 'Confirmed'}
                </span>
              )}
            </article>
          )
        })}
      </section>

      {emailRetries.data && emailRetries.data.length > 0 ? (
        <section className="grid gap-3 rounded-2xl border border-amber-700/20 bg-amber-50/60 p-4 sm:p-5">
          <div>
            <h2 className="font-semibold text-amber-950">Participant email delivery needs attention</h2>
            <p className="mt-1 text-sm text-amber-900">Payment decisions are saved even if an email fails. Retry outstanding notifications here.</p>
          </div>
          {emailRetries.data.map((submission) => (
            <div key={submission.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-700/15 bg-white/70 p-3">
              <span className="text-sm font-medium">{zones.data?.get(submission.zone_id) ?? 'Zone'} · {submission.status === 'confirmed' ? 'Payment confirmed' : 'Payment awaiting verification'}</span>
              <button type="button" onClick={() => retryEmails.mutate(submission.id)} disabled={retryEmails.isPending} className={`inline-flex h-9 items-center gap-2 rounded-full border border-amber-800/20 px-3 text-sm font-semibold text-amber-950 hover:bg-amber-100 disabled:opacity-50 ${focusRing}`}>
                {retryEmails.isPending ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <RotateCcw aria-hidden className="size-4" />}Retry emails
              </button>
            </div>
          ))}
        </section>
      ) : null}
      {emailRetries.isError ? <p role="alert" className="text-sm text-destructive">Email delivery status could not be loaded.</p> : null}

      {submissions.isError ? <p role="alert" className="rounded-2xl border border-destructive/30 p-5 text-sm text-destructive">Payment submissions could not be loaded.</p> : null}
      {submissions.isPending ? <p className="rounded-2xl border border-border p-5 text-sm text-muted-foreground">Loading submissions…</p> : null}
      {submissions.data?.length === 0 ? <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">There are no pending payment submissions.</p> : null}

      {submissions.data && submissions.data.length > 0 ? (
        <div className="grid gap-5 lg:grid-cols-[minmax(16rem,0.8fr)_minmax(0,1.8fr)]">
          <nav aria-label="Pending payment submissions" className="grid content-start gap-2">
            {submissions.data.map((submission) => (
              <button
                type="button"
                key={submission.id}
                onClick={() => {
                  setSelectedId(submission.id)
                  setVerified(false)
                  setNotice(null)
                  setPageError(null)
                }}
                aria-current={activeId === submission.id ? 'true' : undefined}
                className={`grid gap-1 rounded-2xl border p-4 text-left transition-colors ${activeId === submission.id ? 'border-primary bg-primary/5' : 'border-border bg-white/80 hover:bg-muted/30'} ${focusRing}`}
              >
                <span className="text-sm font-semibold">{zones.data?.get(submission.zone_id) ?? 'Zone'}</span>
                <span className="text-xs text-muted-foreground">{new Date(submission.created_at).toLocaleString()}</span>
                <span className="mt-1 text-sm tabular-nums">{submission.amount_received} / {submission.expected_amount} Espees</span>
                {submission.correction_requested_at ? <span className="text-xs font-medium text-amber-800">Awaiting zone correction</span> : null}
              </button>
            ))}
          </nav>

          {selectedSubmission ? (
            <section className="grid content-start gap-5 rounded-2xl border border-border bg-white/80 p-4 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-xl font-bold">{zones.data?.get(selectedSubmission.zone_id) ?? 'Zone'} payment</h2>
                  <p className="mt-1 text-sm text-muted-foreground">Submitted {new Date(selectedSubmission.created_at).toLocaleString()}</p>
                </div>
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">{selectedSubmission.correction_requested_at ? 'Awaiting zone correction' : 'Pending confirmation'}</span>
              </div>

              <dl className="grid gap-3 sm:grid-cols-3">
                <div className="rounded-xl bg-muted/30 p-3"><dt className="text-xs text-muted-foreground">Participants</dt><dd className="mt-1 text-lg font-bold">{participants.data?.length ?? '—'}</dd></div>
                <div className="rounded-xl bg-muted/30 p-3"><dt className="text-xs text-muted-foreground">Expected</dt><dd className="mt-1 text-lg font-bold">{selectedSubmission.expected_amount} Espees</dd></div>
                <div className="rounded-xl bg-muted/30 p-3"><dt className="text-xs text-muted-foreground">Received</dt><dd className="mt-1 text-lg font-bold">{selectedSubmission.amount_received} Espees</dd></div>
              </dl>

              {selectedSubmission.reference ? <p className="text-sm"><span className="font-semibold">Reference:</span> {selectedSubmission.reference}</p> : null}

              {evidenceLink.isError ? <p role="alert" className="text-sm text-destructive">The payment evidence link could not be created.</p> : null}
              {evidenceLink.data ? (
                <a href={evidenceLink.data} target="_blank" rel="noreferrer" className={`inline-flex w-fit items-center gap-2 rounded-full border border-border px-4 py-2 text-sm font-semibold hover:bg-muted/30 ${focusRing}`}>
                  <FileCheck2 aria-hidden className="size-4" />Open payment evidence
                </a>
              ) : null}

              {participants.isError ? <p role="alert" className="text-sm text-destructive">Participant details could not be loaded.</p> : null}
              {participants.isPending ? <p className="text-sm text-muted-foreground">Loading participants…</p> : null}
              {participants.data ? (
                <div className="max-h-72 overflow-auto rounded-xl border border-border">
                  <table className="w-full min-w-[30rem] text-left text-sm">
                    <thead className="sticky top-0 bg-secondary text-xs text-muted-foreground">
                      <tr><th className="px-3 py-2.5 font-semibold">Participant</th><th className="px-3 py-2.5 font-semibold">Category</th><th className="px-3 py-2.5 text-right font-semibold">Fee</th></tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {participants.data.map((participant) => (
                        <tr key={participant.id}>
                          <td className="px-3 py-2.5 font-medium">{participant.title} {participant.first_name} {participant.surname}</td>
                          <td className="px-3 py-2.5 text-muted-foreground">{participant.designation}</td>
                          <td className="px-3 py-2.5 text-right tabular-nums">{participant.fee_amount} Espees</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}

              {discrepancies.length > 0 ? (
                <p role="alert" className="flex gap-2 rounded-xl border border-amber-700/20 bg-amber-50 p-3 text-sm text-amber-900"><AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />{discrepancies[0]}</p>
              ) : (
                <p className="flex gap-2 rounded-xl border border-emerald-700/20 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0" />The submitted amount matches the total for all selected categories.</p>
              )}

              <label className="flex items-start gap-3 text-sm">
                <input type="checkbox" className="mt-0.5 size-4 accent-primary" checked={verified} onChange={(event) => setVerified(event.target.checked)} />
                <span>I independently checked the submitted proof against the organisation’s account and confirm the amount was received.</span>
              </label>

              <div className="grid gap-3 border-t border-border pt-4">
                <label className="grid gap-1.5 text-sm font-medium">
                  Request a correction
                  <textarea className={`${fieldClass} min-h-20 resize-y`} maxLength={500} value={correctionReason} onChange={(event) => setCorrectionReason(event.target.value)} placeholder="Explain what the zone needs to correct or resubmit." />
                </label>
                <div className="flex flex-wrap gap-3">
                  <button type="button" disabled={correction.isPending || !correctionReason.trim()} onClick={() => correction.mutate()} className={`inline-flex h-10 items-center gap-2 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted/30 disabled:opacity-50 ${focusRing}`}>
                    {correction.isPending ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <RotateCcw aria-hidden className="size-4" />}Request correction
                  </button>
                  <button type="button" disabled={confirm.isPending || !verified || !evidenceLink.data || Boolean(selectedSubmission.correction_requested_at) || discrepancies.length > 0 || participants.isPending || !participants.data?.length} onClick={() => confirm.mutate()} className={`inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 ${focusRing}`}>
                    {confirm.isPending ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <ShieldCheck aria-hidden className="size-4" />}Confirm payment and issue tickets
                  </button>
                </div>
              </div>
            </section>
          ) : null}
        </div>
      ) : null}

      <section className="grid gap-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Stage B · Paid delegates</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Only delegates whose payment is confirmed appear here. Unpaid delegates are never included in the KingsPass export.
            </p>
          </div>
          <Link
            to={paths.admin.kingspass}
            className={`inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground ${focusRing}`}
          >
            <Download aria-hidden className="size-4" />
            Export for KingsPass
          </Link>
        </div>
        <ParticipantsExplorer defaultPayment="paid" lockPayment withZoneFilter />
      </section>
    </PageContainer>
  )
}
