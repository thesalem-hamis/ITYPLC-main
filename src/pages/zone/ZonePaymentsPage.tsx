// import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
// import { AlertCircle, CheckCircle2, FileCheck2, FileUp, LoaderCircle, Mail, RotateCcw, Users } from 'lucide-react'
// import { useMemo, useState, type ChangeEvent, type FormEvent } from 'react'

// import { PageContainer } from '@/components/shared/PageContainer'
// import { feeForDesignation } from '@/features/payments/fees'
// import {
//   fetchPaymentSubmissions,
//   fetchSubmissionParticipants,
//   fetchZonePaymentParticipants,
//   runPaymentWorkflow,
//   submitZoneRegistrationPayment,
//   updateParticipantEmail,
//   uploadPaymentEvidence,
//   type PaymentSubmission,
// } from '@/features/payments/api'
// import { useAuth } from '@/lib/auth-context'
// import { supabase } from '@/lib/supabase'

// const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
// const fieldClass = 'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'

// export default function ZonePaymentsPage() {
//   const { profile } = useAuth()
//   const queryClient = useQueryClient()
//   const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
//   const [editingSubmission, setEditingSubmission] = useState<string | null>(null)
//   const [amount, setAmount] = useState('')
//   const [reference, setReference] = useState('')
//   const [search, setSearch] = useState('')
//   const [evidence, setEvidence] = useState<File | null>(null)
//   const [editingEmailFor, setEditingEmailFor] = useState<string | null>(null)
//   const [emailDraft, setEmailDraft] = useState('')
//   const [formError, setFormError] = useState<string | null>(null)
//   const [notice, setNotice] = useState<string | null>(null)
//   const [zonePaymentAmount, setZonePaymentAmount] = useState('')
//   const [zonePaymentReference, setZonePaymentReference] = useState('')
//   const [zonePaymentEvidence, setZonePaymentEvidence] = useState<File | null>(null)

//   const participants = useQuery({
//     queryKey: ['zone-payment-participants', editingSubmission],
//     queryFn: () => fetchZonePaymentParticipants(editingSubmission ?? undefined),
//   })
//   const submissions = useQuery({
//     queryKey: ['zone-payment-submissions'],
//     queryFn: () => fetchPaymentSubmissions(),
//   })
//   const zonePayments = useQuery({
//     queryKey: ['zone-registration-payments'],
//     queryFn: async () => {
//       const { data, error } = await supabase
//         .from('zone_registration_payments')
//         .select('*')
//         .order('submitted_at', { ascending: false })
//       if (error) throw error
//       return data
//     },
//   })

//   const selectedRows = useMemo(
//     () => (participants.data ?? []).filter((row) => selectedIds.has(row.id)),
//     [participants.data, selectedIds],
//   )
//   const expectedAmount = selectedRows.reduce((total, row) => total + (feeForDesignation(row.designation) ?? 0), 0)
//   const missingFee = selectedRows.some((row) => feeForDesignation(row.designation) === undefined)
//   const missingEmail = selectedRows.some((row) => !row.email && !row.guardian_email)
//   const visibleRows = (participants.data ?? []).filter((row) =>
//     `${row.first_name} ${row.surname} ${row.designation ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()),
//   )

//   const saveEmail = useMutation({
//     mutationFn: ({ id, email }: { id: string; email: string }) => updateParticipantEmail(id, email),
//     onSuccess: async () => {
//       setEditingEmailFor(null)
//       setEmailDraft('')
//       setFormError(null)
//       await queryClient.invalidateQueries({ queryKey: ['zone-payment-participants'] })
//     },
//     onError: (error) => setFormError(error instanceof Error ? error.message : 'Participant email could not be updated.'),
//   })

//   const submitZonePayment = useMutation({
//     mutationFn: async () => {
//       if (!profile?.zone_id || !profile.id) throw new Error('Your account is not assigned to a zone.')
//       const amount = Number(zonePaymentAmount)
//       if (!Number.isFinite(amount) || amount < 0) throw new Error('Enter a valid payment amount.')
//       if (!zonePaymentEvidence) throw new Error('Upload payment evidence.')
//       const evidencePath = await uploadPaymentEvidence(profile.zone_id, zonePaymentEvidence)
//       return submitZoneRegistrationPayment({
//         zoneId: profile.zone_id,
//         submittedBy: profile.id,
//         amountReceived: amount,
//         reference: zonePaymentReference,
//         evidencePath,
//       })
//     },
//     onSuccess: async () => {
//       setZonePaymentAmount('')
//       setZonePaymentReference('')
//       setZonePaymentEvidence(null)
//       setFormError(null)
//       setNotice('Registration payment submitted to HQ for confirmation.')
//       await queryClient.invalidateQueries({ queryKey: ['zone-registration-payments'] })
//     },
//     onError: (error) => setFormError(error instanceof Error ? error.message : 'The zone payment could not be submitted.'),
//   })

//   const submit = useMutation({
//     mutationFn: async () => {
//       if (!profile?.zone_id) throw new Error('Your account is not assigned to a zone.')
//       if (selectedIds.size === 0) throw new Error('Select at least one participant.')
//       if (selectedIds.size > 500) throw new Error('A payment submission can include up to 500 participants.')
//       if (missingFee) throw new Error('A selected participant has no approved registration fee.')
//       if (!evidence) throw new Error('Upload the payment evidence file.')
//       const received = Number(amount)
//       if (!Number.isFinite(received) || received < 0) throw new Error('Enter a valid payment amount.')

//       const evidencePath = await uploadPaymentEvidence(profile.zone_id, evidence)
//       return runPaymentWorkflow('submit', {
//         registrationIds: [...selectedIds],
//         amountReceived: received,
//         reference: reference.trim() || null,
//         evidencePath,
//         submissionId: editingSubmission,
//       })
//     },
//     onSuccess: async (result) => {
//       setSelectedIds(new Set())
//       setEditingSubmission(null)
//       setAmount('')
//       setReference('')
//       setEvidence(null)
//       setSearch('')
//       setFormError(null)
//       setNotice(
//         result.emailFailures
//           ? `Payment submitted. ${result.emailFailures} participant notification(s) could not be sent and need a retry.`
//           : 'Payment submitted for Super Admin verification. Participants remain unconfirmed until it is approved.',
//       )
//       await Promise.all([
//         queryClient.invalidateQueries({ queryKey: ['zone-payment-participants'] }),
//         queryClient.invalidateQueries({ queryKey: ['zone-payment-submissions'] }),
//         queryClient.invalidateQueries({ queryKey: ['participants'] }),
//       ])
//     },
//     onError: (error) => setFormError(error instanceof Error ? error.message : 'The payment could not be submitted.'),
//   })

//   async function beginRevision(submission: PaymentSubmission) {
//     setFormError(null)
//     try {
//       const rows = await fetchSubmissionParticipants(submission.id)
//       setEditingSubmission(submission.id)
//       setSelectedIds(new Set(rows.map((row) => row.id)))
//       setAmount(String(submission.amount_received))
//       setReference(submission.reference ?? '')
//       setEvidence(null)
//       setNotice(null)
//     } catch (error) {
//       setFormError(error instanceof Error ? error.message : 'The submission could not be loaded.')
//     }
//   }

//   function toggleParticipant(id: string, checked: boolean) {
//     setSelectedIds((current) => {
//       const next = new Set(current)
//       if (checked) next.add(id)
//       else next.delete(id)
//       return next
//     })
//   }

//   function chooseEvidence(event: ChangeEvent<HTMLInputElement>) {
//     setEvidence(event.target.files?.[0] ?? null)
//   }

//   function cancelRevision() {
//     setEditingSubmission(null)
//     setSelectedIds(new Set())
//     setAmount('')
//     setReference('')
//     setEvidence(null)
//   }

//   function handleSubmit(event: FormEvent<HTMLFormElement>) {
//     event.preventDefault()
//     setFormError(null)
//     setNotice(null)
//     submit.mutate()
//   }

//   return (
//     <PageContainer className="grid gap-6 py-6 sm:py-10">
//       <header>
//         <p className="text-sm font-semibold uppercase tracking-widest text-primary">Zone payment desk</p>
//         <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Submit payment for verification</h1>
//         <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
//           Select the participants covered by a payment, enter the amount received, and attach one proof file. Marking participants here does not confirm payment or issue tickets; the Super Admin verifies every submission.
//         </p>
//       </header>

//       {notice ? <p role="status" className="rounded-2xl border border-emerald-600/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p> : null}
//       {formError ? <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{formError}</p> : null}

//       <section className="grid gap-4 rounded-2xl border border-border bg-white/80 p-4 sm:p-5">
//         <div>
//           <h2 className="font-semibold">Submit zone registration payment</h2>
//           <p className="mt-1 text-sm text-muted-foreground">HQ must verify this payment before registration spaces are allocated.</p>
//         </div>
//         <div className="grid gap-3 sm:grid-cols-3">
//           <label className="grid gap-1.5 text-sm font-medium">
//             Amount received
//             <input type="number" min="0" step="0.01" className={fieldClass} value={zonePaymentAmount} onChange={(event) => setZonePaymentAmount(event.target.value)} />
//           </label>
//           <label className="grid gap-1.5 text-sm font-medium">
//             Payment reference
//             <input className={fieldClass} maxLength={200} value={zonePaymentReference} onChange={(event) => setZonePaymentReference(event.target.value)} />
//           </label>
//           <label className="grid gap-1.5 text-sm font-medium">
//             Payment evidence
//             <input type="file" accept="application/pdf,image/jpeg,image/png" className={fieldClass} onChange={(event) => setZonePaymentEvidence(event.target.files?.[0] ?? null)} />
//           </label>
//         </div>
//         <button
//           type="button"
//           disabled={submitZonePayment.isPending}
//           onClick={() => submitZonePayment.mutate()}
//           className={`h-11 w-fit rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50 ${focusRing}`}
//         >
//           {submitZonePayment.isPending ? 'Submitting…' : 'Submit to HQ'}
//         </button>
//         {zonePayments.data?.length ? (
//           <div className="grid gap-2 border-t border-border pt-3">
//             {zonePayments.data.slice(0, 5).map((payment) => (
//               <p key={payment.id} className="text-sm text-muted-foreground">
//                 {payment.amount_received} Espees · {payment.status === 'confirmed' ? 'Confirmed by HQ' : payment.status === 'rejected' ? 'Rejected' : 'Awaiting HQ verification'}
//                 {payment.reference ? ` · ${payment.reference}` : ''}
//               </p>
//             ))}
//           </div>
//         ) : null}
//       </section>

//       <form onSubmit={handleSubmit} className="grid gap-5">
//         <section className="overflow-hidden rounded-2xl border border-border bg-white/80">
//           <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border p-4 sm:px-5">
//             <div>
//               <h2 className="font-semibold">Eligible participants</h2>
//               <p className="mt-1 text-sm text-muted-foreground">Only registered, not-yet-confirmed participants can be included.</p>
//             </div>
//             <label className="sr-only" htmlFor="payment-participant-search">Search participants</label>
//             <input id="payment-participant-search" className={`${fieldClass} max-w-sm`} placeholder="Search name or designation" value={search} onChange={(event) => setSearch(event.target.value)} />
//           </div>
//           {participants.isError ? <p role="alert" className="p-5 text-sm text-destructive">Participants could not be loaded. Refresh and try again.</p> : null}
//           {participants.isPending ? <p className="p-5 text-sm text-muted-foreground">Loading participants…</p> : null}
//           {participants.data && visibleRows.length === 0 ? <p className="p-5 text-sm text-muted-foreground">No eligible participants match your search.</p> : null}
//           {visibleRows.length > 0 ? (
//             <div className="max-h-[28rem] overflow-auto">
//               <table className="w-full min-w-[44rem] text-left text-sm">
//                 <thead className="sticky top-0 bg-secondary text-xs text-muted-foreground">
//                   <tr>
//                     <th className="w-12 px-4 py-3"><span className="sr-only">Select</span></th>
//                     <th className="px-4 py-3 font-semibold">Participant</th>
//                     <th className="px-4 py-3 font-semibold">Designation</th>
//                     <th className="px-4 py-3 font-semibold">Notification email</th>
//                     <th className="px-4 py-3 text-right font-semibold">Fee (Espees)</th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-border">
//                   {visibleRows.map((row) => {
//                     const fee = feeForDesignation(row.designation)
//                     return (
//                       <tr key={row.id} className="hover:bg-muted/30">
//                         <td className="px-4 py-3">
//                           <input
//                             type="checkbox"
//                             className={`size-4 accent-primary ${focusRing}`}
//                             checked={selectedIds.has(row.id)}
//                             onChange={(event) => toggleParticipant(row.id, event.target.checked)}
//                             aria-label={`Include ${row.first_name} ${row.surname}`}
//                           />
//                         </td>
//                         <td className="px-4 py-3 font-medium">{row.title} {row.first_name} {row.surname}</td>
//                         <td className="px-4 py-3 text-muted-foreground">{row.designation ?? 'No designation'}</td>
//                         <td className="px-4 py-3">
//                           {editingEmailFor === row.id ? (
//                             <div className="flex min-w-56 items-center gap-2">
//                               <label className="sr-only" htmlFor={`payment-email-${row.id}`}>Participant email</label>
//                               <input id={`payment-email-${row.id}`} className={`${fieldClass} h-9 min-w-0`} type="email" maxLength={254} value={emailDraft} onChange={(event) => setEmailDraft(event.target.value)} />
//                               <button type="button" disabled={saveEmail.isPending} onClick={() => saveEmail.mutate({ id: row.id, email: emailDraft })} className={`rounded-full bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50 ${focusRing}`}>{saveEmail.isPending ? 'Saving…' : 'Save'}</button>
//                             </div>
//                           ) : (
//                             <button type="button" onClick={() => { setEditingEmailFor(row.id); setEmailDraft(row.email ?? '') }} className={`inline-flex items-center gap-1.5 text-left text-xs ${row.email || row.guardian_email ? 'text-muted-foreground' : 'font-semibold text-amber-800'} ${focusRing}`}>
//                               <Mail aria-hidden className="size-3.5 shrink-0" />
//                               <span className="max-w-40 truncate">{row.email ?? row.guardian_email ?? 'Add email'}</span>
//                             </button>
//                           )}
//                         </td>
//                         <td className="px-4 py-3 text-right tabular-nums">{fee ?? 'Fee needed'}</td>
//                       </tr>
//                     )
//                   })}
//                 </tbody>
//               </table>
//             </div>
//           ) : null}
//           <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/20 px-4 py-3 text-sm">
//             <span className="inline-flex items-center gap-2 text-muted-foreground"><Users aria-hidden className="size-4" />{selectedIds.size} selected</span>
//             <span className="font-semibold">Expected total: {expectedAmount} Espees</span>
//           </div>
//         </section>

//         <section className="grid gap-4 rounded-2xl border border-border bg-white/80 p-4 sm:grid-cols-2 sm:p-5">
//           <label className="grid gap-1.5 text-sm font-medium">
//             Amount received (Espees)
//             <input className={fieldClass} type="number" min="0" step="0.01" value={amount} onChange={(event) => setAmount(event.target.value)} required />
//             <span className="text-xs font-normal text-muted-foreground">Super Admin reconciliation compares this with the expected total above.</span>
//           </label>
//           <label className="grid gap-1.5 text-sm font-medium">
//             Payment reference (optional)
//             <input className={fieldClass} maxLength={200} value={reference} onChange={(event) => setReference(event.target.value)} placeholder="Bank transfer or deposit reference" />
//           </label>
//           <label className="grid gap-1.5 text-sm font-medium sm:col-span-2">
//             Proof of payment
//             <input className={fieldClass} type="file" accept="application/pdf,image/jpeg,image/png" onChange={chooseEvidence} required={!editingSubmission} />
//             <span className="text-xs font-normal text-muted-foreground">PDF, JPEG, or PNG; maximum 10 MB. Proof is stored privately.</span>
//           </label>
//           {editingSubmission ? (
//             <p className="flex items-start gap-2 text-sm text-amber-800 sm:col-span-2"><RotateCcw aria-hidden className="mt-0.5 size-4 shrink-0" />You are correcting a submission. Replace the proof with the updated evidence before resubmitting.</p>
//           ) : null}
//           {missingFee ? <p role="alert" className="text-sm text-destructive sm:col-span-2">A selected participant has an unrecognized designation and cannot be submitted until corrected.</p> : null}
//           {missingEmail ? <p role="alert" className="text-sm text-amber-800 sm:col-span-2">Add an email address for every selected participant before submitting, so they can receive payment updates and their QR ticket.</p> : null}
//           <div className="flex flex-wrap gap-3 sm:col-span-2">
//             <button type="submit" disabled={submit.isPending || saveEmail.isPending || selectedIds.size === 0 || missingFee || missingEmail} className={`inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50 ${focusRing}`}>
//               {submit.isPending ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <FileUp aria-hidden className="size-4" />}
//               {submit.isPending ? 'Submitting…' : editingSubmission ? 'Resubmit correction' : 'Submit payment for verification'}
//             </button>
//             {editingSubmission ? <button type="button" onClick={cancelRevision} className={`h-11 rounded-full border border-border px-5 text-sm font-semibold ${focusRing}`}>Cancel correction</button> : null}
//           </div>
//         </section>
//       </form>

//       <section className="grid gap-3">
//         <div>
//           <h2 className="text-xl font-bold">Submission history</h2>
//           <p className="mt-1 text-sm text-muted-foreground">Payment submissions and any action requested by the Super Admin.</p>
//         </div>
//         {submissions.isError ? <p role="alert" className="text-sm text-destructive">Payment history could not be loaded.</p> : null}
//         {submissions.data?.length === 0 ? <div className="rounded-2xl border border-dashed border-border p-6 text-sm text-muted-foreground">No payment submissions yet.</div> : null}
//         <div className="grid gap-3">
//           {submissions.data?.map((submission) => (
//             <article key={submission.id} className="grid gap-3 rounded-2xl border border-border bg-white/80 p-4 sm:grid-cols-[1fr_auto] sm:items-center sm:p-5">
//               <div>
//                 <div className="flex flex-wrap items-center gap-2">
//                   <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${submission.status === 'confirmed' ? 'bg-emerald-50 text-emerald-700' : submission.correction_requested_at ? 'bg-amber-50 text-amber-800' : 'bg-sky-50 text-sky-800'}`}>
//                     {submission.status === 'confirmed' ? 'Confirmed' : submission.correction_requested_at ? 'Correction requested' : 'Awaiting verification'}
//                   </span>
//                   <span className="text-xs text-muted-foreground">{new Date(submission.created_at).toLocaleString()}</span>
//                 </div>
//                 <p className="mt-2 text-sm font-semibold">{submission.amount_received} received / {submission.expected_amount} expected Espees</p>
//                 {submission.reference ? <p className="mt-1 text-sm text-muted-foreground">Reference: {submission.reference}</p> : null}
//                 {submission.correction_note ? <p className="mt-2 flex items-start gap-2 text-sm text-amber-800"><AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />{submission.correction_note}</p> : null}
//                 {submission.status === 'confirmed' ? <p className="mt-2 inline-flex items-center gap-1.5 text-sm text-emerald-700"><CheckCircle2 aria-hidden className="size-4" />Participants have been confirmed.</p> : null}
//               </div>
//               {submission.status === 'pending' && submission.correction_requested_at ? (
//                 <button type="button" onClick={() => void beginRevision(submission)} className={`inline-flex h-10 items-center justify-center gap-2 rounded-full border border-border px-4 text-sm font-semibold hover:bg-muted/30 ${focusRing}`}>
//                   <FileCheck2 aria-hidden className="size-4" />Revise submission
//                 </button>
//               ) : null}
//             </article>
//           ))}
//         </div>
//       </section>
//     </PageContainer>
//   )
// }

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Plus, RefreshCw } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'

import { PageContainer } from '@/components/shared/PageContainer'
import { fetchZoneAllocations } from '@/features/allocations/api'
import {
  fetchPaymentSubmissions,
  fetchSubmissionParticipants,
  fetchZonePaymentParticipants,
  runPaymentWorkflow,
  updateParticipantEmail,
  uploadPaymentEvidence,
  type PaymentSubmission,
} from '@/features/payments/api'
import { EligibleParticipantsTable } from '@/features/payments/EligibleParticipantsTable'
import { feeForDesignation } from '@/features/payments/fees'
import { PaymentForm } from '@/features/payments/PaymentForm'
import { PaymentStepper } from '@/features/payments/PaymentStepper'
import { SubmissionHistory } from '@/features/payments/SubmissionHistory'
import { VOUCHER_QUERY_KEY, useZoneVoucher } from '@/features/payments/useVoucher'
import { VoucherStatCards } from '@/features/payments/VoucherStatCards'
import { VoucherTopUpDialog } from '@/features/payments/VoucherTopUpDialog'
import { checkBatchAgainstVoucher } from '@/features/payments/voucher'
import { useAuth } from '@/lib/auth-context'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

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
  const [justSubmitted, setJustSubmitted] = useState(false)
  const [topUpOpen, setTopUpOpen] = useState(false)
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
  const { voucher, isPending: voucherPending, refetch: refetchVoucher } = useZoneVoucher(zoneId)
  // Voucher spaces HQ has issued to this zone (RLS scopes the overview to the
  // zone's own row). A zone may only select/submit within its unused spaces;
  // the submit RPC enforces the same gate server-side, counting reservations
  // from other pending submissions.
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
  const voucherCheck = voucher
    ? checkBatchAgainstVoucher(voucher, expectedAmount, revising ? Number(revising.expected_amount) : 0)
    : null

  const hasSelection = selectedIds.size > 0
  const readyToSubmit = hasSelection && amount !== '' && evidence !== null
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
      if (!evidence) throw new Error('Upload the payment evidence file.')
      const received = Number(amount)
      if (!Number.isFinite(received) || received < 0) throw new Error('Enter a valid payment amount.')

      const evidencePath = await uploadPaymentEvidence(zoneId, evidence)
      // Zones can only *submit*. Participants stay unpaid until HQ approves the
      // submission through the payment-workflow function.
      return runPaymentWorkflow('submit', {
        registrationIds: [...selectedIds],
        amountReceived: received,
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
      setFormError(null)
      setJustSubmitted(true)
      setNotice(
        result.emailFailures
          ? `Payment submitted. ${result.emailFailures} participant notification(s) could not be sent and need a retry.`
          : 'Payment submitted for HQ verification. Participants stay unconfirmed until it is approved.',
      )
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['zone-payment-participants'] }),
        queryClient.invalidateQueries({ queryKey: ['zone-payment-submissions'] }),
        queryClient.invalidateQueries({ queryKey: ['participants'] }),
        queryClient.invalidateQueries({ queryKey: ['zone-allocations'] }),
        queryClient.invalidateQueries({ queryKey: VOUCHER_QUERY_KEY }),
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
      setEvidence(null)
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
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setNotice(null)
    submit.mutate()
  }

  function refreshAll() {
    void Promise.all([participants.refetch(), submissions.refetch(), refetchVoucher(), allocations.refetch()])
  }

  return (
    <PageContainer className="grid max-w-7xl gap-5 py-6 sm:py-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          {/* <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary" aria-hidden><Wallet className="size-7" /></span> */}
          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">Payments</h1>
            <p className="mt-1 max-w-2xl text-sm text-muted-foreground">Manage your zone remittances, track submissions and monitor HQ verification.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <button type="button" aria-label="Refresh payments" onClick={refreshAll} className={`grid size-10 place-items-center rounded-full border border-border bg-card hover:bg-muted ${focusRing}`}>
            <RefreshCw aria-hidden className={`size-4 ${participants.isFetching || submissions.isFetching ? 'animate-spin' : ''}`} />
          </button>
          <button type="button" onClick={() => setTopUpOpen(true)} className={`inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold hover:bg-muted ${focusRing}`}>
            <Plus aria-hidden className="size-4" />Top up voucher
          </button>
        </div>
      </header>

      {notice ? <p role="status" className="rounded-2xl border border-emerald-600/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300">{notice}</p> : null}
      {formError ? <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{formError}</p> : null}

      <VoucherStatCards voucher={voucher} loading={voucherPending} />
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
          <PaymentForm
            selectedCount={selectedIds.size}
            expectedAmount={expectedAmount}
            amount={amount}
            onAmountChange={setAmount}
            reference={reference}
            onReferenceChange={setReference}
            evidence={evidence}
            onEvidenceChange={setEvidence}
            onFileRejected={setFormError}
            submitting={submit.isPending}
            revising={Boolean(editingSubmission)}
            missingFee={missingFee}
            missingEmail={missingEmail}
            voucherShortfall={hasSelection && voucherCheck ? voucherCheck.shortfall : 0}
            voucherBlockedReason={voucherBlockedReason}
          />
          {editingSubmission ? (
            <button type="button" onClick={cancelRevision} className={`h-10 rounded-xl border border-border text-sm font-semibold hover:bg-muted ${focusRing}`}>Cancel correction</button>
          ) : null}
        </div>
      </form>

      <SubmissionHistory submissions={submissions.data} loading={submissions.isPending} failed={submissions.isError} onRevise={(item) => void beginRevision(item)} />

      <VoucherTopUpDialog
        open={topUpOpen}
        onOpenChange={setTopUpOpen}
        zoneId={zoneId}
        userId={profile?.id}
        onSubmitted={setNotice}
      />
    </PageContainer>
  )
}
