import { CheckCircle2, FileText, LoaderCircle, RefreshCw, Send, UploadCloud, X } from 'lucide-react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo, useState, type FormEvent, type DragEvent } from 'react'

import { PageContainer } from '@/components/shared/PageContainer'
import { fetchZoneAllocations } from '@/features/allocations/api'
import {
  fetchPaymentSubmissions,
  fetchSubmissionParticipants,
  fetchZonePaymentParticipants,
  runPaymentWorkflow,
  updateParticipantEmail,
  type PaymentSubmission,
} from '@/features/payments/api'
import { EligibleParticipantsTable } from '@/features/payments/EligibleParticipantsTable'
import { feeForDesignation } from '@/features/payments/fees'
import { PaymentStepper } from '@/features/payments/PaymentStepper'
import { SubmissionHistory } from '@/features/payments/SubmissionHistory'
import { checkBatchAgainstVoucher } from '@/features/payments/voucher'
import { useAuth } from '@/lib/auth-context'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const fieldClass = 'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'
const ACCEPTED = ['application/pdf', 'image/jpeg', 'image/png']

export default function ZonePaymentsPage() {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const zoneId = profile?.zone_id ?? null

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [editingSubmission, setEditingSubmission] = useState<string | null>(null)
  const [revisingCount, setRevisingCount] = useState(0)
  const [amount, setAmount] = useState('')
  const [reference, setReference] = useState('')
  const [evidence, setEvidence] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [justSubmitted, setJustSubmitted] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const participants = useQuery({
    queryKey: ['zone-payment-participants', editingSubmission],
    queryFn: () => fetchZonePaymentParticipants(editingSubmission ?? undefined),
  })
  const submissions = useQuery({
    queryKey: ['zone-payment-submissions'],
    queryFn: () => fetchPaymentSubmissions(),
  })
  const allocations = useQuery({
    queryKey: ['zone-allocations'],
    queryFn: fetchZoneAllocations,
    enabled: Boolean(zoneId),
  })
  const zoneAllocation = allocations.data?.find((row) => row.zone_id === zoneId)
  const voucherSpacesKnown = zoneAllocation !== undefined
  const approvedSpaces = zoneAllocation?.approved_spaces ?? 0
  const remainingSpaces = zoneAllocation?.remaining_spaces ?? 0
  const selectionCap = voucherSpacesKnown ? remainingSpaces + revisingCount : null

  const voucherBlockedReason = allocations.isError
    ? 'Your issued voucher balance could not be loaded. Refresh the page or try again before submitting.'
    : !voucherSpacesKnown
      ? 'Checking your issued voucher balance…'
      : approvedSpaces <= 0
        ? 'No voucher has been issued to your zone yet. Ask HQ to issue Espees voucher, you cannot submit a payment until they do.'
        : selectedIds.size > (selectionCap ?? 0)
          ? `You selected ${selectedIds.size} delegates but only ${selectionCap} unused voucher space(s) remain. Reduce the selection or ask HQ to issue more voucher.`
          : null

  function handleSelectionChange(next: Set<string>) {
    if (selectionCap !== null && next.size > selectionCap) {
      setFormError(
        approvedSpaces <= 0
          ? 'No voucher has been issued to your zone yet. Ask HQ to issue Espees voucher before selecting delegates for payment.'
          : `Your unused voucher covers ${selectionCap} more delegate(s). Reduce the selection or contact HQ for more voucher.`,
      )
      return
    }
    setSelectedIds(next)
    setJustSubmitted(false)
  }

  const selectedRows = useMemo(
    () => (participants.data ?? []).filter((row) => selectedIds.has(row.id)),
    [participants.data, selectedIds],
  )
  const expectedAmount = selectedRows.reduce((total, row) => total + (feeForDesignation(row.designation) ?? 0), 0)
  const missingFee = selectedRows.some((row) => feeForDesignation(row.designation) === undefined)
  const missingEmail = selectedRows.some((row) => !row.email && !row.guardian_email)

  const revising = submissions.data?.find((item) => item.id === editingSubmission)
  const voucherCheck = voucherSpacesKnown && zoneId
    ? checkBatchAgainstVoucher(
        {
          zoneId,
          allocated: approvedSpaces,
          committed: 0,
          consumed: 0,
          available: remainingSpaces,
          pendingCount: 0,
          correctionCount: 0,
          confirmedCount: 0,
          overcommitted: false,
          remainingRatio: approvedSpaces > 0 ? Math.min(Math.max(remainingSpaces / approvedSpaces, 0), 1) : 0,
        },
        expectedAmount,
        revising ? Number(revising.expected_amount) : 0,
      )
    : null

  const hasSelection = selectedIds.size > 0
  const readyToSubmit = hasSelection && !missingFee && !missingEmail && !voucherBlockedReason
  const step = justSubmitted ? 4 : readyToSubmit ? 3 : hasSelection ? 2 : 1

  const saveEmail = useMutation({
    mutationFn: ({ id, email }: { id: string; email: string }) => updateParticipantEmail(id, email),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['zone-payment-participants'] }),
  })

  const submit = useMutation({
    mutationFn: async () => {
      if (!zoneId) throw new Error('Your account is not assigned to a zone.')
      if (selectedIds.size === 0) throw new Error('Select at least one participant.')
      if (selectedIds.size > 500) throw new Error('A payment submission can include up to 500 participants.')
      if (missingFee) throw new Error('A selected participant has no approved registration fee.')
      if (voucherBlockedReason) throw new Error(voucherBlockedReason)

      // Amount defaults to the auto-calculated total; manually entered amount overrides it.
      const amountReceived = amount.trim() ? Number(amount) : expectedAmount
      if (!Number.isFinite(amountReceived) || amountReceived < 0) throw new Error('Enter a valid payment amount.')

      let evidencePath: string | null = null
      if (evidence) {
        const { uploadPaymentEvidence } = await import('@/features/payments/api')
        evidencePath = await uploadPaymentEvidence(zoneId, evidence)
      }

      return runPaymentWorkflow('submit', {
        registrationIds: [...selectedIds],
        amountReceived,
        reference: reference.trim() || null,
        evidencePath,
        submissionId: editingSubmission,
      })
    },
    onSuccess: async (result) => {
      setSelectedIds(new Set())
      setEditingSubmission(null)
      setRevisingCount(0)
      setAmount('')
      setReference('')
      setEvidence(null)
      setDragging(false)
      setFormError(null)
      setJustSubmitted(true)
      setNotice(
        result.emailFailures
          ? `Payment submitted. ${result.emailFailures} participant notification(s) could not be sent and need a retry.`
          : 'Payment submitted successfully and confirmed automatically.',
      )
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['zone-payment-participants'] }),
        queryClient.invalidateQueries({ queryKey: ['zone-payment-submissions'] }),
        queryClient.invalidateQueries({ queryKey: ['participants'] }),
        queryClient.invalidateQueries({ queryKey: ['zone-allocations'] }),
      ])
    },
    onError: (error) => setFormError(error instanceof Error ? error.message : 'The payment could not be submitted.'),
  })

  async function beginRevision(submission: PaymentSubmission) {
    setFormError(null)
    try {
      const rows = await fetchSubmissionParticipants(submission.id)
      setEditingSubmission(submission.id)
      setRevisingCount(rows.length)
      setSelectedIds(new Set(rows.map((row) => row.id)))
      setAmount(String(submission.amount_received))
      setReference(submission.reference ?? '')
      setNotice(null)
      setJustSubmitted(false)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      setFormError(error instanceof Error ? error.message : 'The submission could not be loaded.')
    }
  }

  function cancelRevision() {
    setEditingSubmission(null)
    setRevisingCount(0)
    setSelectedIds(new Set())
    setAmount('')
    setReference('')
    setEvidence(null)
    setDragging(false)
    setNotice(null)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setNotice(null)
    submit.mutate()
  }

  function acceptFile(file: File | undefined) {
    if (!file) return
    if (!ACCEPTED.includes(file.type)) {
      setFormError('Upload a PDF, JPEG, or PNG payment proof.')
      return
    }
    if (file.size === 0 || file.size > 10 * 1024 * 1024) {
      setFormError('Payment proof must be 10 MB or smaller.')
      return
    }
    setEvidence(file)
    setFormError(null)
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragging(false)
    acceptFile(event.dataTransfer.files[0])
  }

  function refreshAll() {
    void Promise.all([participants.refetch(), submissions.refetch(), allocations.refetch()])
  }

  return (
    <PageContainer className="grid max-w-7xl gap-5 py-6 sm:py-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">Payments</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
              Select delegates covered by your zone’s issued Espees voucher and submit for HQ verification.
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" aria-label="Refresh payments" onClick={refreshAll} className={`grid size-10 place-items-center rounded-full border border-border bg-card hover:bg-muted ${focusRing}`}>
            <RefreshCw aria-hidden className={`size-4 ${participants.isFetching || submissions.isFetching ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </header>

      {justSubmitted ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 backdrop-blur-sm px-6 py-4 flex items-center gap-4 text-emerald-800 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="relative size-10 rounded-full bg-emerald-100 flex items-center justify-center shadow-lg shadow-emerald-200/40">
            <CheckCircle2 className="size-6 text-emerald-600 animate-bounce" />
            <div className="absolute -inset-px size-full rounded-full border-2 border-emerald-300 animate-ping" />
          </div>
          <div>
            <h3 className="font-semibold text-emerald-900">Payment Submitted Successfully</h3>
            <p className="text-sm text-emerald-700">
              Your delegates are now queued for automatic confirmation. You will receive an email once verified.
            </p>
          </div>
        </div>
      ) : (
        <>
          {notice ? (
            <p role="status" className="rounded-2xl border border-emerald-600/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300 animate-in fade-in duration-300">
              {notice}
            </p>
          ) : null}
          {formError ? (
            <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive animate-in fade-in duration-300">
              {formError}
            </p>
          ) : null}
        </>
      )}

      {voucherSpacesKnown && approvedSpaces <= 0 ? (
        <p role="alert" className="rounded-2xl border border-amber-600/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          HQ has not issued any voucher to your zone yet. You can prepare your delegate list, but payments can only be submitted after HQ issues Espees voucher to your zone.
        </p>
      ) : null}
      <PaymentStepper current={step} />

      <form onSubmit={handleSubmit} className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
        <EligibleParticipantsTable
          rows={participants.data}
          loading={participants.isPending}
          failed={participants.isError}
          selectedIds={selectedIds}
          onSelectionChange={handleSelectionChange}
          onSaveEmail={async (id, email) => { await saveEmail.mutateAsync({ id, email }) }}
        />
        <div className="grid gap-3">
          <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
            <div className="grid gap-2 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Selected delegates</span>
                <span className="font-semibold tabular-nums">{selectedIds.size}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Total (Espees)</span>
                <span className="font-bold text-primary tabular-nums">{expectedAmount}</span>
              </div>
              {missingFee ? (
                <p role="alert" className="text-xs text-destructive">A selected participant has an unrecognised designation and cannot be submitted until corrected.</p>
              ) : null}
              {missingEmail ? (
                <p role="alert" className="text-xs text-amber-800 dark:text-amber-300">Add an email for every selected participant so they receive payment updates and their QR ticket.</p>
              ) : null}
              {voucherBlockedReason ? (
                <p role="alert" className="text-xs text-destructive">{voucherBlockedReason}</p>
              ) : null}
            </div>

            <div className="mt-4 border-t border-border pt-4 grid gap-3 sm:grid-cols-2">
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-muted-foreground">Amount Received (Espees)</label>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  className={fieldClass}
                  placeholder="Enter amount received"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
                <p className="text-[11px] text-muted-foreground">Optional — defaults to the expected total above.</p>
              </div>
              <div className="grid gap-1.5">
                <label className="text-xs font-medium text-muted-foreground">Payment Reference (Optional)</label>
                <input
                  maxLength={200}
                  className={fieldClass}
                  placeholder="e.g. TRX123456789"
                  value={reference}
                  onChange={(event) => setReference(event.target.value)}
                />
              </div>
              <div className="grid gap-1.5 sm:col-span-2">
                <span className="text-xs font-medium text-muted-foreground">Proof of Payment</span>
                <div
                  onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={onDrop}
                  className={`relative grid place-items-center gap-1 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors focus-within:border-primary ${dragging ? 'border-emerald-500 bg-emerald-50' : 'border-border bg-muted/20'}`}
                >
                  {evidence ? (
                    <div className="flex items-center gap-3 text-sm">
                      <FileText aria-hidden className="size-5 text-emerald-600" />
                      <span className="max-w-56 truncate font-medium">{evidence.name}</span>
                      <span className="text-xs text-muted-foreground">{(evidence.size / 1024 / 1024).toFixed(2)} MB</span>
                      <button type="button" aria-label="Remove file" onClick={() => { setEvidence(null); setDragging(false) }} className={`relative z-10 grid size-6 place-items-center rounded-full hover:bg-emerald-50 text-emerald-600 ${focusRing}`}><X aria-hidden className="size-3.5" /></button>
                    </div>
                  ) : (
                    <>
                      <UploadCloud aria-hidden className="size-8 text-muted-foreground" />
                      <p className="text-sm font-medium text-muted-foreground">Drag and drop your file here</p>
                      <p className="text-xs text-muted-foreground">or <span className="font-semibold text-primary">click to browse</span></p>
                      <p className="text-[11px] text-muted-foreground">PDF, JPEG or PNG · Max 10 MB</p>
                      <input
                        type="file"
                        aria-label="Upload proof of payment"
                        accept="application/pdf,image/jpeg,image/png"
                        className="absolute inset-0 cursor-pointer opacity-0"
                        onChange={(event) => { acceptFile(event.target.files?.[0]) }}
                      />
                    </>
                  )}
                  <p className="text-[11px] text-muted-foreground">Optional — submit without a receipt if preferred.</p>
                </div>
              </div>
            </div>

            {(voucherCheck?.shortfall ?? 0) > 0 ? (
              <p role="status" className="mt-3 flex items-start gap-2 rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
                This batch is above your available voucher by {voucherCheck?.shortfall ?? 0} Espee(s). HQ may hold it until your allocation is topped up.
              </p>
            ) : null}
            <button
              type="submit"
              disabled={submit.isPending || saveEmail.isPending || !readyToSubmit}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-br from-emerald-600 to-teal-700 px-6 py-4 text-base font-semibold text-white shadow-xl shadow-emerald-500/30 transition-all hover:from-emerald-500 hover:to-teal-600 hover:shadow-emerald-500/50 hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]`}
            >
              {submit.isPending ? (
                <span className="flex items-center gap-2 animate-pulse">
                  <LoaderCircle className="size-5 animate-spin" /> Submitting…
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Send className="size-5" />
                  Submit Payment for Verification
                </span>
              )}
            </button>
            {editingSubmission ? (
              <button type="button" onClick={cancelRevision} className={`mt-3 h-11 rounded-xl border border-border text-sm font-semibold hover:bg-muted ${focusRing}`}>
                Cancel correction
              </button>
            ) : null}
          </section>
        </div>
      </form>

      <SubmissionHistory submissions={submissions.data} loading={submissions.isPending} failed={submissions.isError} onRevise={(item) => void beginRevision(item)} />
    </PageContainer>
  )
}
