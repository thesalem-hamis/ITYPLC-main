// import {
//   CheckCircle2,
//   FileText,
//   LoaderCircle,
//   RefreshCw,
//   Send,
//   UploadCloud,
//   X,
//   Coins,
//   Clock3,
//   BadgeCheck,
//   Hourglass,
// } from 'lucide-react'
// import { useEffect, useMemo, useState, type FormEvent, type DragEvent } from 'react'
// import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

// import { PageContainer } from '@/components/shared/PageContainer'
// import { fetchZoneAllocations } from '@/features/allocations/api'
// import {
//   fetchPaymentSubmissions,
//   fetchSubmissionParticipants,
//   fetchZonePaymentParticipants,
//   runPaymentWorkflow,
//   updateParticipantEmail,
//   type PaymentSubmission,
// } from '@/features/payments/api'
// import { EligibleParticipantsTable } from '@/features/payments/EligibleParticipantsTable'
// import { feeForDesignation } from '@/features/payments/fees'
// import { SubmissionHistory } from '@/features/payments/SubmissionHistory'
// import { checkBatchAgainstVoucher } from '@/features/payments/voucher'
// import { supabase } from '@/lib/supabase'
// import { useAuth } from '@/lib/auth-context'

// const focusRing =
//   'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

// const ACCEPTED = ['application/pdf', 'image/jpeg', 'image/png']

// const formatEspees = (amount: number) =>
//   new Intl.NumberFormat('en-NG').format(amount)

// function getSubmissionStatus(submission: PaymentSubmission): string {
//   const row = submission as unknown as Record<string, unknown>

//   return String(
//     row.status ??
//     row.verification_status ??
//     row.payment_status ??
//     '',
//   ).toLowerCase().replace(/[\s-]+/g, '_')
// }

// function isPendingSubmission(submission: PaymentSubmission) {
//   return [
//     'pending',
//     'submitted',
//     'pending_verification',
//     'awaiting_verification',
//   ].includes(getSubmissionStatus(submission))
// }

// function isApprovedSubmission(submission: PaymentSubmission) {
//   return [
//     'approved',
//     'confirmed',
//     'verified',
//   ].includes(getSubmissionStatus(submission))
// }

// export default function ZonePaymentsPage() {
//   const { profile } = useAuth()
//   const queryClient = useQueryClient()
//   const zoneId = profile?.zone_id ?? null

//   const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
//   const [editingSubmission, setEditingSubmission] = useState<string | null>(null)
//   const [revisingCount, setRevisingCount] = useState(0)
//   const [evidenceFiles, setEvidenceFiles] = useState<File[]>([])
//   const [dragging, setDragging] = useState(false)
//   const [justSubmitted, setJustSubmitted] = useState(false)
//   const [formError, setFormError] = useState<string | null>(null)
//   const [notice, setNotice] = useState<string | null>(null)

//   const participants = useQuery({
//     queryKey: ['zone-payment-participants', editingSubmission],
//     queryFn: () =>
//       fetchZonePaymentParticipants(editingSubmission ?? undefined),
//   })

//   const submissions = useQuery({
//     queryKey: ['zone-payment-submissions'],
//     queryFn: () => fetchPaymentSubmissions(),
//   })

//   const allocations = useQuery({
//     queryKey: ['zone-allocations'],
//     queryFn: fetchZoneAllocations,
//     enabled: Boolean(zoneId),
//   })

//   const zoneAllocation = allocations.data?.find(
//     (row) => row.zone_id === zoneId,
//   )

//   const voucherSpacesKnown = zoneAllocation !== undefined
//   const approvedSpaces = zoneAllocation?.approved_spaces ?? 0
//   const remainingSpaces = zoneAllocation?.remaining_spaces ?? 0

//   const selectionCap = voucherSpacesKnown
//     ? remainingSpaces + revisingCount
//     : null

//   // Payment summary calculations
//   const paymentSubmissions = submissions.data ?? []

//   const submittedAmount = paymentSubmissions
//     .filter(isPendingSubmission)
//     .reduce(
//       (total, item) => total + Number(item.expected_amount || 0),
//       0,
//     )

//   const approvedAmount = paymentSubmissions
//     .filter(isApprovedSubmission)
//     .reduce(
//       (total, item) => total + Number(item.expected_amount || 0),
//       0,
//     )

//   const pendingSubmissionsCount = paymentSubmissions.filter(
//     isPendingSubmission,
//   ).length

//   // Real-time updates
//   useEffect(() => {
//     if (!zoneId) return

//     const channel = supabase.channel('zone-payment-submissions-realtime')

//     channel
//       .on(
//         'postgres_changes',
//         {
//           event: 'UPDATE',
//           schema: 'public',
//           table: 'payment_submissions',
//           filter: `zone_id=eq.${zoneId}`,
//         },
//         () => {
//           void participants.refetch()
//           void submissions.refetch()
//           void allocations.refetch()
//         },
//       )
//       .subscribe()

//     return () => {
//       supabase.removeChannel(channel)
//     }
//   }, [zoneId, participants, submissions, allocations])

//   const voucherBlockedReason = allocations.isError
//     ? 'Your issued voucher balance could not be loaded. Refresh the page or try again before submitting.'
//     : !voucherSpacesKnown
//       ? 'Checking your issued voucher balance…'
//       : approvedSpaces <= 0
//         ? 'No voucher has been issued to your zone yet. Ask HQ to issue Espees voucher, you cannot submit a payment until they do.'
//         : selectedIds.size > (selectionCap ?? 0)
//           ? `You selected ${selectedIds.size} delegates but only ${selectionCap} unused voucher space(s) remain. Reduce the selection or ask HQ to issue more voucher.`
//           : null

//   function handleSelectionChange(next: Set<string>) {
//     if (selectionCap !== null && next.size > selectionCap) {
//       setFormError(
//         approvedSpaces <= 0
//           ? 'No voucher has been issued to your zone yet. Ask HQ to issue Espees voucher before selecting delegates for payment.'
//           : `Your unused voucher covers ${selectionCap} more delegate(s). Reduce the selection or contact HQ for more voucher.`,
//       )
//       return
//     }

//     setSelectedIds(next)
//     setJustSubmitted(false)
//   }

//   const selectedRows = useMemo(
//     () =>
//       (participants.data ?? []).filter((row) =>
//         selectedIds.has(row.id),
//       ),
//     [participants.data, selectedIds],
//   )

//   const expectedAmount = selectedRows.reduce(
//     (total, row) =>
//       total + (feeForDesignation(row.designation) ?? 0),
//     0,
//   )

//   const missingFee = selectedRows.some(
//     (row) => feeForDesignation(row.designation) === undefined,
//   )

//   const missingEmail = selectedRows.some(
//     (row) => !row.email && !row.guardian_email,
//   )

//   const revising = submissions.data?.find(
//     (item) => item.id === editingSubmission,
//   )

//   const voucherCheck =
//     voucherSpacesKnown && zoneId
//       ? checkBatchAgainstVoucher(
//           {
//             zoneId,
//             allocated: approvedSpaces,
//             committed: 0,
//             consumed: 0,
//             available: remainingSpaces,
//             pendingCount: 0,
//             correctionCount: 0,
//             confirmedCount: 0,
//             overcommitted: false,
//             remainingRatio:
//               approvedSpaces > 0
//                 ? Math.min(
//                     Math.max(remainingSpaces / approvedSpaces, 0),
//                     1,
//                   )
//                 : 0,
//           },
//           expectedAmount,
//           revising ? Number(revising.expected_amount) : 0,
//         )
//       : null

//   const hasSelection = selectedIds.size > 0

//   const readyToSubmit =
//     hasSelection &&
//     !missingFee &&
//     !missingEmail &&
//     !voucherBlockedReason

//   const saveEmail = useMutation({
//     mutationFn: ({ id, email }: { id: string; email: string }) =>
//       updateParticipantEmail(id, email),

//     onSuccess: () =>
//       queryClient.invalidateQueries({
//         queryKey: ['zone-payment-participants'],
//       }),
//   })

//   const submit = useMutation({
//     mutationFn: async () => {
//       if (!zoneId)
//         throw new Error('Your account is not assigned to a zone.')

//       if (selectedIds.size === 0)
//         throw new Error('Select at least one participant.')

//       if (selectedIds.size > 500)
//         throw new Error(
//           'A payment submission can include up to 500 participants.',
//         )

//       if (missingFee)
//         throw new Error(
//           'A selected participant has no approved registration fee.',
//         )

//       if (voucherBlockedReason)
//         throw new Error(voucherBlockedReason)

//       const amountReceived = expectedAmount

//       let evidencePath: string | null = null

//       if (evidenceFiles.length > 0) {
//         const { uploadPaymentEvidence } = await import(
//           '@/features/payments/api'
//         )

//         const paths = await Promise.all(
//           evidenceFiles.map((file) =>
//             uploadPaymentEvidence(zoneId, file),
//           ),
//         )

//         evidencePath = JSON.stringify(paths)
//       }

//       return runPaymentWorkflow('submit', {
//         registrationIds: [...selectedIds],
//         amountReceived,
//         reference: null,
//         evidencePath,
//         submissionId: editingSubmission,
//       })
//     },

//     onSuccess: async (result) => {
//       setSelectedIds(new Set())
//       setEditingSubmission(null)
//       setRevisingCount(0)
//       setEvidenceFiles([])
//       setDragging(false)
//       setFormError(null)
//       setJustSubmitted(true)

//       setNotice(
//         result.emailFailures
//           ? `Payment confirmed. ${result.emailFailures} participant confirmation email(s) need to be retried.`
//           : 'Payment confirmed. Your delegates are now marked Paid.',
//       )

//       await Promise.all([
//         queryClient.invalidateQueries({
//           queryKey: ['zone-payment-participants'],
//         }),
//         queryClient.invalidateQueries({
//           queryKey: ['zone-payment-submissions'],
//         }),
//         queryClient.invalidateQueries({
//           queryKey: ['participants'],
//         }),
//         queryClient.invalidateQueries({
//           queryKey: ['zone-allocations'],
//         }),
//         queryClient.invalidateQueries({
//           queryKey: ['kingspass-delegates'],
//         }),
//       ])
//     },

//     onError: (error) =>
//       setFormError(
//         error instanceof Error
//           ? error.message
//           : 'The payment could not be submitted.',
//       ),
//   })

//   async function beginRevision(submission: PaymentSubmission) {
//     setFormError(null)

//     try {
//       const rows = await fetchSubmissionParticipants(submission.id)

//       setEditingSubmission(submission.id)
//       setRevisingCount(rows.length)
//       setSelectedIds(new Set(rows.map((row) => row.id)))
//       setNotice(null)
//       setJustSubmitted(false)

//       window.scrollTo({ top: 0, behavior: 'smooth' })
//     } catch (error) {
//       setFormError(
//         error instanceof Error
//           ? error.message
//           : 'The submission could not be loaded.',
//       )
//     }
//   }

//   function cancelRevision() {
//     setEditingSubmission(null)
//     setRevisingCount(0)
//     setSelectedIds(new Set())
//     setEvidenceFiles([])
//     setDragging(false)
//     setNotice(null)
//   }

//   function handleSubmit(event: FormEvent<HTMLFormElement>) {
//     event.preventDefault()
//     setFormError(null)
//     setNotice(null)
//     submit.mutate()
//   }

//   function acceptFiles(files: FileList | null) {
//     if (!files || files.length === 0) return

//     const valid: File[] = []

//     for (const file of Array.from(files)) {
//       if (!ACCEPTED.includes(file.type)) {
//         setFormError(
//           `"${file.name}" is not a supported file type. Use PDF, JPEG, or PNG.`,
//         )
//         return
//       }

//       if (file.size === 0 || file.size > 10 * 1024 * 1024) {
//         setFormError(
//           `"${file.name}" must be 10 MB or smaller.`,
//         )
//         return
//       }

//       valid.push(file)
//     }

//     setEvidenceFiles([...evidenceFiles, ...valid])
//     setFormError(null)
//   }

//   function onDrop(event: DragEvent<HTMLDivElement>) {
//     event.preventDefault()
//     setDragging(false)
//     acceptFiles(event.dataTransfer.files)
//   }

//   function refreshAll() {
//     void Promise.all([
//       participants.refetch(),
//       submissions.refetch(),
//       allocations.refetch(),
//     ])
//   }

//   return (
//     <PageContainer className="grid max-w-7xl gap-5 py-6 sm:py-8">

//       {/* PAGE HEADER */}
//       <header className="flex flex-wrap items-start justify-between gap-4">
//         <div className="flex items-center gap-4">
//           <div>
//             <h1 className="text-2xl font-bold sm:text-3xl">
//               Payments
//             </h1>

//             <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
//               Select delegates covered by your zone’s issued Espees
//               voucher and submit for HQ verification.
//             </p>
//           </div>
//         </div>

//         <div className="flex gap-2">
//           <button
//             type="button"
//             aria-label="Refresh payments"
//             onClick={refreshAll}
//             className={`grid size-10 place-items-center rounded-full border border-border bg-card hover:bg-muted ${focusRing}`}
//           >
//             <RefreshCw
//               aria-hidden
//               className={`size-4 ${
//                 participants.isFetching || submissions.isFetching
//                   ? 'animate-spin'
//                   : ''
//               }`}
//             />
//           </button>
//         </div>
//       </header>

//       {/* PAYMENT SUMMARY CARDS */}
//       <section
//         aria-label="Payment summary"
//         className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
//       >
//         {/* AVAILABLE VOUCHER */}
//         <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 transition-shadow hover:shadow-sm">
//           <div className="flex items-center justify-between gap-2">
//             <p className="text-xs font-medium text-muted-foreground">
//               Available Voucher
//             </p>

//             <Coins className="size-4 text-amber-600" />
//           </div>

//           <h2 className="mt-2 text-xl font-bold tabular-nums sm:text-2xl">
//             {allocations.isPending
//               ? '—'
//               : `${formatEspees(remainingSpaces)} Espees`}
//           </h2>

//           <p className="mt-2 text-xs text-muted-foreground">
//             {allocations.isError
//               ? 'Unable to load voucher balance'
//               : voucherSpacesKnown
//                 ? `Out of ${formatEspees(approvedSpaces)} issued Espees`
//                 : 'Loading voucher information...'}
//           </p>
//         </div>

//         {/* SUBMITTED FOR VERIFICATION */}
//         <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 transition-shadow hover:shadow-sm">
//           <div className="flex items-center justify-between gap-2">
//             <p className="text-xs font-medium text-muted-foreground">
//               Submitted for Verification
//             </p>

//             <Clock3 className="size-4 text-amber-600" />
//           </div>

//           <h2 className="mt-2 text-xl font-bold tabular-nums sm:text-2xl">
//             {submissions.isPending
//               ? '—'
//               : `${formatEspees(submittedAmount)} Espees`}
//           </h2>

//           <p className="mt-2 text-xs text-muted-foreground">
//             {submissions.isError
//               ? 'Unable to load submissions'
//               : `${pendingSubmissionsCount} submission${
//                   pendingSubmissionsCount === 1 ? '' : 's'
//                 } pending`}
//           </p>
//         </div>

//         {/* APPROVED */}
//         <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 transition-shadow hover:shadow-sm">
//           <div className="flex items-center justify-between gap-2">
//             <p className="text-xs font-medium text-muted-foreground">
//               Approved
//             </p>

//             <BadgeCheck className="size-4 text-emerald-600" />
//           </div>

//           <h2 className="mt-2 text-xl font-bold tabular-nums sm:text-2xl">
//             {submissions.isPending
//               ? '—'
//               : `${formatEspees(approvedAmount)} Espees`}
//           </h2>

//           <p className="mt-2 text-xs text-muted-foreground">
//             Across{' '}
//             {
//               paymentSubmissions.filter(isApprovedSubmission).length
//             }{' '}
//             approved submission
//             {paymentSubmissions.filter(isApprovedSubmission).length === 1
//               ? ''
//               : 's'}
//           </p>
//         </div>

//         {/* PENDING SUBMISSIONS */}
//         <div className="rounded-2xl border border-border bg-card p-4 sm:p-5 transition-shadow hover:shadow-sm">
//           <div className="flex items-center justify-between gap-2">
//             <p className="text-xs font-medium text-muted-foreground">
//               Pending Submissions
//             </p>

//             <Hourglass className="size-4 text-rose-500" />
//           </div>

//           <h2 className="mt-2 text-xl font-bold tabular-nums sm:text-2xl">
//             {submissions.isPending
//               ? '—'
//               : pendingSubmissionsCount}
//           </h2>

//           <p className="mt-2 text-xs text-muted-foreground">
//             Awaiting HQ review
//           </p>
//         </div>
//       </section>

//       {/* SUCCESS MESSAGE */}
//       {justSubmitted ? (
//         <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 backdrop-blur-sm px-6 py-4 flex items-center gap-4 text-emerald-800 animate-in fade-in slide-in-from-bottom-2 duration-500">
//           <div className="relative size-10 rounded-full bg-emerald-100 flex items-center justify-center shadow-lg shadow-emerald-200/40">
//             <CheckCircle2 className="size-6 text-emerald-600 animate-bounce" />

//             <div className="absolute -inset-px size-full rounded-full border-2 border-emerald-300 animate-ping" />
//           </div>

//           <div>
//             <h3 className="font-semibold text-emerald-900">
//               Payment Confirmed
//             </h3>

//             <p className="text-sm text-emerald-700">
//               Your delegates are now marked Paid. They will appear on
//               the Zone Delegate Page and Admin Kings Pass immediately.
//             </p>
//           </div>
//         </div>
//       ) : (
//         <>
//           {notice ? (
//             <p
//               role="status"
//               className="rounded-2xl border border-emerald-600/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300 animate-in fade-in duration-300"
//             >
//               {notice}
//             </p>
//           ) : null}

//           {formError ? (
//             <p
//               role="alert"
//               className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive animate-in fade-in duration-300"
//             >
//               {formError}
//             </p>
//           ) : null}
//         </>
//       )}

//       {/* VOUCHER WARNING */}
//       {voucherSpacesKnown && approvedSpaces <= 0 ? (
//         <p
//           role="alert"
//           className="rounded-2xl border border-amber-600/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300"
//         >
//           HQ has not issued any voucher to your zone yet. You can
//           prepare your delegate list, but payments can only be submitted
//           after HQ issues Espees voucher to your zone.
//         </p>
//       ) : null}

//       {/* PAYMENT FORM */}
//       <form
//         onSubmit={handleSubmit}
//         className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
//       >
//         <EligibleParticipantsTable
//           rows={participants.data}
//           loading={participants.isPending}
//           failed={participants.isError}
//           selectedIds={selectedIds}
//           onSelectionChange={handleSelectionChange}
//           onSaveEmail={async (id, email) => {
//             await saveEmail.mutateAsync({ id, email })
//           }}
//         />

//         <div className="grid gap-3">
//           <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
//             <div className="grid gap-2 text-sm">
//               <div className="flex items-center justify-between">
//                 <span className="text-muted-foreground">
//                   Selected delegates
//                 </span>

//                 <span className="font-semibold tabular-nums">
//                   {selectedIds.size}
//                 </span>
//               </div>

//               <div className="flex items-center justify-between">
//                 <span className="text-muted-foreground">
//                   Total (Espees)
//                 </span>

//                 <span className="font-bold text-primary tabular-nums">
//                   {expectedAmount}
//                 </span>
//               </div>

//               {missingFee ? (
//                 <p role="alert" className="text-xs text-destructive">
//                   A selected participant has an unrecognised designation
//                   and cannot be submitted until corrected.
//                 </p>
//               ) : null}

//               {missingEmail ? (
//                 <p role="alert" className="text-xs text-amber-800 dark:text-amber-300">
//                   Add an email for every selected participant so they
//                   receive payment updates and their QR ticket.
//                 </p>
//               ) : null}

//               {voucherBlockedReason ? (
//                 <p role="alert" className="text-xs text-destructive">
//                   {voucherBlockedReason}
//                 </p>
//               ) : null}
//             </div>

//             {/* PROOF OF PAYMENT */}
//             <div className="mt-4 border-t border-border pt-4 grid gap-3 sm:grid-cols-1">
//               <div className="grid gap-1.5 sm:col-span-1">
//                 <span className="text-xs font-medium text-muted-foreground">
//                   Proof of Payment
//                 </span>

//                 <div
//                   onDragOver={(event) => {
//                     event.preventDefault()
//                     setDragging(true)
//                   }}
//                   onDragLeave={() => setDragging(false)}
//                   onDrop={onDrop}
//                   className={`relative grid place-items-center gap-1 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors focus-within:border-primary ${
//                     dragging
//                       ? 'border-emerald-500 bg-emerald-50'
//                       : 'border-border bg-muted/20'
//                   }`}
//                 >
//                   {evidenceFiles.length > 0 ? (
//                     <div className="flex flex-col items-center gap-2 text-sm">
//                       <div className="flex items-center gap-3 w-full max-w-xs">
//                         <FileText
//                           aria-hidden
//                           className="size-5 text-emerald-600"
//                         />

//                         <span className="max-w-40 truncate font-medium">
//                           {evidenceFiles.length} file(s) selected
//                         </span>

//                         <span className="text-xs text-muted-foreground">
//                           {evidenceFiles
//                             .reduce((sum, f) => sum + f.size, 0)
//                             .toFixed(2)}{' '}
//                           MB total
//                         </span>

//                         <button
//                           type="button"
//                           aria-label="Remove all files"
//                           onClick={() => {
//                             setEvidenceFiles([])
//                             setDragging(false)
//                           }}
//                           className={`relative z-10 grid size-6 place-items-center rounded-full hover:bg-emerald-50 text-emerald-600 ${focusRing}`}
//                         >
//                           <X aria-hidden className="size-3.5" />
//                         </button>
//                       </div>

//                       <ul className="w-full max-w-xs text-xs text-muted-foreground divide-y divide-border mt-2">
//                         {evidenceFiles.map((file, i) => (
//                           <li
//                             key={i}
//                             className="flex justify-between py-1"
//                           >
//                             <span className="truncate">
//                               {file.name}
//                             </span>

//                             <span className="font-mono tabular-nums">
//                               {(file.size / 1024 / 1024).toFixed(2)} MB
//                             </span>
//                           </li>
//                         ))}
//                       </ul>
//                     </div>
//                   ) : (
//                     <>
//                       <UploadCloud
//                         aria-hidden
//                         className="size-8 text-muted-foreground"
//                       />

//                       <p className="text-sm font-medium text-muted-foreground">
//                         Drag and drop your files here
//                       </p>

//                       <p className="text-xs text-muted-foreground">
//                         or{' '}
//                         <span className="font-semibold text-primary">
//                           click to browse
//                         </span>
//                       </p>

//                       <p className="text-[11px] text-muted-foreground">
//                         PDF, JPEG or PNG · Max 10 MB each · Optional
//                       </p>

//                       <input
//                         type="file"
//                         multiple
//                         aria-label="Upload proof of payment"
//                         accept="application/pdf,image/jpeg,image/png"
//                         className="absolute inset-0 cursor-pointer opacity-0"
//                         onChange={(event) => {
//                           acceptFiles(event.target.files)
//                         }}
//                       />
//                     </>
//                   )}

//                   <p className="text-[11px] text-muted-foreground mt-2">
//                     Optional — submit without a receipt if preferred.
//                   </p>
//                 </div>
//               </div>
//             </div>

//             {/* VOUCHER SHORTFALL */}
//             {(voucherCheck?.shortfall ?? 0) > 0 ? (
//               <p
//                 role="status"
//                 className="mt-3 flex items-start gap-2 rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300"
//               >
//                 This batch is above your available voucher by{' '}
//                 {voucherCheck?.shortfall ?? 0} Espee(s). HQ may hold it
//                 until your allocation is topped up.
//               </p>
//             ) : null}

//             {/* SUBMIT BUTTON */}
//             <button
//               type="submit"
//               disabled={
//                 submit.isPending ||
//                 saveEmail.isPending ||
//                 !readyToSubmit
//               }
//               className={`inline-flex w-full items-center justify-center gap-3 rounded-2xl bg-primary px-6 py-3 text-base font-semibold text-primary-foreground shadow-md transition-all hover:bg-primary/90 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed ${focusRing}`}
//             >
//               {submit.isPending ? (
//                 <span className="flex items-center gap-2 animate-pulse">
//                   <LoaderCircle className="size-5 animate-spin" />
//                   Submitting…
//                 </span>
//               ) : (
//                 <span className="flex items-center gap-2">
//                   <Send className="size-5" />
//                   Submit Payment for Verification
//                 </span>
//               )}
//             </button>

//             {editingSubmission ? (
//               <button
//                 type="button"
//                 onClick={cancelRevision}
//                 className={`mt-3 h-11 rounded-xl border border-border text-sm font-semibold hover:bg-muted ${focusRing}`}
//               >
//                 Cancel correction
//               </button>
//             ) : null}
//           </section>
//         </div>
//       </form>

//       {/* SUBMISSION HISTORY */}
//       <SubmissionHistory
//         submissions={submissions.data}
//         loading={submissions.isPending}
//         failed={submissions.isError}
//         onRevise={(item) => void beginRevision(item)}
//       />

//     </PageContainer>
//   )
// }


import {
  CheckCircle2,
  FileText,
  LoaderCircle,
  RefreshCw,
  Send,
  UploadCloud,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent, type DragEvent } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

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
import { SubmissionHistory } from '@/features/payments/SubmissionHistory'
import { checkBatchAgainstVoucher } from '@/features/payments/voucher'
import { VoucherStatCards } from '@/features/payments/VoucherStatCards'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth-context'

const focusRing =
  'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

const ACCEPTED = ['application/pdf', 'image/jpeg', 'image/png']

function getSubmissionStatus(submission: PaymentSubmission): string {
  const row = submission as unknown as Record<string, unknown>

  return String(
    row.status ??
    row.verification_status ??
    row.payment_status ??
    '',
  ).toLowerCase().replace(/[\s-]+/g, '_')
}

function isPendingSubmission(submission: PaymentSubmission) {
  return [
    'pending',
    'submitted',
    'pending_verification',
    'awaiting_verification',
  ].includes(getSubmissionStatus(submission))
}

function isApprovedSubmission(submission: PaymentSubmission) {
  return [
    'approved',
    'confirmed',
    'verified',
  ].includes(getSubmissionStatus(submission))
}

export default function ZonePaymentsPage() {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const zoneId = profile?.zone_id ?? null

  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [editingSubmission, setEditingSubmission] = useState<string | null>(null)
  const [revisingCount, setRevisingCount] = useState(0)
  const [evidenceFiles, setEvidenceFiles] = useState<File[]>([])
  const [dragging, setDragging] = useState(false)
  const [justSubmitted, setJustSubmitted] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)

  const participants = useQuery({
    queryKey: ['zone-payment-participants', editingSubmission],
    queryFn: () =>
      fetchZonePaymentParticipants(editingSubmission ?? undefined),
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

  const zoneAllocation = allocations.data?.find(
    (row) => row.zone_id === zoneId,
  )

  const voucherSpacesKnown = zoneAllocation !== undefined
  const approvedSpaces = zoneAllocation?.approved_spaces ?? 0
  const remainingSpaces = zoneAllocation?.remaining_spaces ?? 0

  const selectionCap = voucherSpacesKnown
    ? remainingSpaces + revisingCount
    : null

  // Payment summary calculations
  const paymentSubmissions = submissions.data ?? []

  const submittedAmount = paymentSubmissions
    .filter(isPendingSubmission)
    .reduce(
      (total, item) => total + Number(item.expected_amount || 0),
      0,
    )

  const approvedAmount = paymentSubmissions
    .filter(isApprovedSubmission)
    .reduce(
      (total, item) => total + Number(item.expected_amount || 0),
      0,
    )

  const pendingSubmissionsCount = paymentSubmissions.filter(
    isPendingSubmission,
  ).length

  // Figures for the summary cards. Stays undefined (cards show "—") until both queries have data.
  const voucherSummary =
    zoneId && voucherSpacesKnown && submissions.data
      ? {
          zoneId,
          allocated: approvedSpaces,
          committed: submittedAmount,
          consumed: approvedAmount,
          available: remainingSpaces,
          pendingCount: pendingSubmissionsCount,
          correctionCount: paymentSubmissions.filter(
            (item) => isPendingSubmission(item) && item.correction_requested_at,
          ).length,
          confirmedCount: paymentSubmissions.filter(isApprovedSubmission).length,
          overcommitted: remainingSpaces < 0,
          remainingRatio:
            approvedSpaces > 0
              ? Math.min(Math.max(remainingSpaces / approvedSpaces, 0), 1)
              : 0,
        }
      : undefined

  // Real-time updates
  useEffect(() => {
    if (!zoneId) return

    const channel = supabase.channel('zone-payment-submissions-realtime')

    channel
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'payment_submissions',
          filter: `zone_id=eq.${zoneId}`,
        },
        () => {
          void participants.refetch()
          void submissions.refetch()
          void allocations.refetch()
        },
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'zone_registration_capacity',
          filter: `zone_id=eq.${zoneId}`,
        },
        () => {
          void participants.refetch()
          void submissions.refetch()
          void allocations.refetch()
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [zoneId, participants, submissions, allocations])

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
    () =>
      (participants.data ?? []).filter((row) =>
        selectedIds.has(row.id),
      ),
    [participants.data, selectedIds],
  )

  const expectedAmount = selectedRows.reduce(
    (total, row) =>
      total + (feeForDesignation(row.designation) ?? 0),
    0,
  )

  const missingFee = selectedRows.some(
    (row) => feeForDesignation(row.designation) === undefined,
  )

  const missingEmail = selectedRows.some(
    (row) => !row.email && !row.guardian_email,
  )

  const revising = submissions.data?.find(
    (item) => item.id === editingSubmission,
  )

  const voucherCheck =
    voucherSpacesKnown && zoneId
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
            remainingRatio:
              approvedSpaces > 0
                ? Math.min(
                    Math.max(remainingSpaces / approvedSpaces, 0),
                    1,
                  )
                : 0,
          },
          expectedAmount,
          revising ? Number(revising.expected_amount) : 0,
        )
      : null

  const hasSelection = selectedIds.size > 0

  const readyToSubmit =
    hasSelection &&
    !missingFee &&
    !missingEmail &&
    !voucherBlockedReason

  const saveEmail = useMutation({
    mutationFn: ({ id, email }: { id: string; email: string }) =>
      updateParticipantEmail(id, email),

    onSuccess: () =>
      queryClient.invalidateQueries({
        queryKey: ['zone-payment-participants'],
      }),
  })

  const submit = useMutation({
    mutationFn: async () => {
      if (!zoneId)
        throw new Error('Your account is not assigned to a zone.')

      if (selectedIds.size === 0)
        throw new Error('Select at least one participant.')

      if (selectedIds.size > 500)
        throw new Error(
          'A payment submission can include up to 500 participants.',
        )

      if (missingFee)
        throw new Error(
          'A selected participant has no approved registration fee.',
        )

      if (voucherBlockedReason)
        throw new Error(voucherBlockedReason)

      const amountReceived = expectedAmount

      let evidencePath: string | null = null

      if (evidenceFiles.length > 0) {
        const { uploadPaymentEvidence } = await import(
          '@/features/payments/api'
        )

        const paths = await Promise.all(
          evidenceFiles.map((file) =>
            uploadPaymentEvidence(zoneId, file),
          ),
        )

        evidencePath = JSON.stringify(paths)
      }

      return runPaymentWorkflow('submit', {
        registrationIds: [...selectedIds],
        amountReceived,
        reference: null,
        evidencePath,
        submissionId: editingSubmission,
      })
    },

    onSuccess: async (result) => {
      setSelectedIds(new Set())
      setEditingSubmission(null)
      setRevisingCount(0)
      setEvidenceFiles([])
      setDragging(false)
      setFormError(null)
      setJustSubmitted(true)

      setNotice(
        result.emailFailures
          ? `Payment confirmed. ${result.emailFailures} participant confirmation email(s) need to be retried.`
          : 'Payment confirmed. Your delegates are now marked Paid.',
      )

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ['zone-payment-participants'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['zone-payment-submissions'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['participants'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['zone-allocations'],
        }),
        queryClient.invalidateQueries({
          queryKey: ['kingspass-delegates'],
        }),
      ])
    },

    onError: (error) =>
      setFormError(
        error instanceof Error
          ? error.message
          : 'The payment could not be submitted.',
      ),
  })

  async function beginRevision(submission: PaymentSubmission) {
    setFormError(null)

    try {
      const rows = await fetchSubmissionParticipants(submission.id)

      setEditingSubmission(submission.id)
      setRevisingCount(rows.length)
      setSelectedIds(new Set(rows.map((row) => row.id)))
      setNotice(null)
      setJustSubmitted(false)

      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      setFormError(
        error instanceof Error
          ? error.message
          : 'The submission could not be loaded.',
      )
    }
  }

  function cancelRevision() {
    setEditingSubmission(null)
    setRevisingCount(0)
    setSelectedIds(new Set())
    setEvidenceFiles([])
    setDragging(false)
    setNotice(null)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFormError(null)
    setNotice(null)
    submit.mutate()
  }

  function acceptFiles(files: FileList | null) {
    if (!files || files.length === 0) return

    const valid: File[] = []

    for (const file of Array.from(files)) {
      if (!ACCEPTED.includes(file.type)) {
        setFormError(
          `"${file.name}" is not a supported file type. Use PDF, JPEG, or PNG.`,
        )
        return
      }

      if (file.size === 0 || file.size > 10 * 1024 * 1024) {
        setFormError(
          `"${file.name}" must be 10 MB or smaller.`,
        )
        return
      }

      valid.push(file)
    }

    setEvidenceFiles([...evidenceFiles, ...valid])
    setFormError(null)
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragging(false)
    acceptFiles(event.dataTransfer.files)
  }

  function refreshAll() {
    void Promise.all([
      participants.refetch(),
      submissions.refetch(),
      allocations.refetch(),
    ])
  }

  return (
    <PageContainer className="grid max-w-7xl gap-5 py-6 sm:py-8">

      {/* PAGE HEADER */}
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1">
        <h1 className="text-2xl font-bold sm:text-3xl">
          Payments
        </h1>

        <button
          type="button"
          aria-label="Refresh payments"
          onClick={refreshAll}
          className={`grid size-10 place-items-center rounded-full border border-border bg-card hover:bg-muted ${focusRing}`}
        >
          <RefreshCw
            aria-hidden
            className={`size-4 ${
              participants.isFetching || submissions.isFetching
                ? 'animate-spin'
                : ''
            }`}
          />
        </button>

        <p className="col-span-2 max-w-2xl text-sm text-muted-foreground">
          Select delegates covered by your zone’s issued Espees
          voucher and submit for HQ verification.
        </p>
      </header>

      {/* PAYMENT SUMMARY CARDS */}
      <VoucherStatCards voucher={voucherSummary} />

      {allocations.isError || submissions.isError ? (
        <p role="alert" className="text-sm text-destructive">
          Unable to load your voucher figures. Use the refresh button to try again.
        </p>
      ) : null}

      {/* SUCCESS MESSAGE */}
      {justSubmitted ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 backdrop-blur-sm px-6 py-4 flex items-center gap-4 text-emerald-800 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="relative size-10 rounded-full bg-emerald-100 flex items-center justify-center shadow-lg shadow-emerald-200/40">
            <CheckCircle2 className="size-6 text-emerald-600 animate-bounce" />

            <div className="absolute -inset-px size-full rounded-full border-2 border-emerald-300 animate-ping" />
          </div>

          <div>
            <h3 className="font-semibold text-emerald-900">
              Payment Confirmed
            </h3>

            <p className="text-sm text-emerald-700">
              Your delegates are now marked Paid. They will appear on
              the Zone Delegate Page and Admin Kings Pass immediately.
            </p>
          </div>
        </div>
      ) : (
        <>
          {notice ? (
            <p
              role="status"
              className="rounded-2xl border border-emerald-600/20 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-800 dark:text-emerald-300 animate-in fade-in duration-300"
            >
              {notice}
            </p>
          ) : null}

          {formError ? (
            <p
              role="alert"
              className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive animate-in fade-in duration-300"
            >
              {formError}
            </p>
          ) : null}
        </>
      )}

      {/* VOUCHER WARNING */}
      {voucherSpacesKnown && approvedSpaces <= 0 ? (
        <p
          role="alert"
          className="rounded-2xl border border-amber-600/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300"
        >
          HQ has not issued any voucher to your zone yet. You can
          prepare your delegate list, but payments can only be submitted
          after HQ issues Espees voucher to your zone.
        </p>
      ) : null}

      {/* PAYMENT FORM */}
      <form
        onSubmit={handleSubmit}
        className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
      >
        <EligibleParticipantsTable
          rows={participants.data}
          loading={participants.isPending}
          failed={participants.isError}
          selectedIds={selectedIds}
          onSelectionChange={handleSelectionChange}
          onSaveEmail={async (id, email) => {
            await saveEmail.mutateAsync({ id, email })
          }}
        />

        <div className="grid gap-3">
          <section className="rounded-2xl border border-border bg-card p-4 sm:p-5">
            <div className="grid gap-2 text-sm">
              <dl className="grid grid-cols-2 gap-3 rounded-2xl border border-primary/15 bg-primary/5 p-4">
                <div>
                  <dt className="text-xs text-muted-foreground">Selected delegates</dt>
                  <dd className="mt-1 text-lg font-bold tabular-nums">{selectedIds.size}</dd>
                </div>
                <div>
                  <dt className="text-xs text-muted-foreground">Total (Espees)</dt>
                  <dd className="mt-1 text-lg font-bold text-primary tabular-nums">{expectedAmount}</dd>
                </div>
              </dl>

              {missingFee ? (
                <p role="alert" className="text-xs text-destructive">
                  A selected participant has an unrecognised designation
                  and cannot be submitted until corrected.
                </p>
              ) : null}

              {missingEmail ? (
                <p role="alert" className="text-xs text-amber-800 dark:text-amber-300">
                  Add an email for every selected participant so they
                  receive payment updates and their QR ticket.
                </p>
              ) : null}

              {voucherBlockedReason ? (
                <p role="alert" className="text-xs text-destructive">
                  {voucherBlockedReason}
                </p>
              ) : null}
            </div>

            {/* PROOF OF PAYMENT */}
            <div className="mt-4 border-t border-border pt-4 grid gap-3 sm:grid-cols-1">
              <div className="grid gap-1.5 sm:col-span-1">
                <span className="text-xs font-medium text-muted-foreground">
                  Proof of Payment
                </span>

                <div
                  onDragOver={(event) => {
                    event.preventDefault()
                    setDragging(true)
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={onDrop}
                  className={`relative grid place-items-center gap-1 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors focus-within:border-primary ${
                    dragging
                      ? 'border-emerald-500 bg-emerald-50'
                      : 'border-border bg-muted/20'
                  }`}
                >
                  {evidenceFiles.length > 0 ? (
                    <div className="flex flex-col items-center gap-2 text-sm">
                      <div className="flex items-center gap-3 w-full max-w-xs">
                        <FileText
                          aria-hidden
                          className="size-5 text-emerald-600"
                        />

                        <span className="max-w-40 truncate font-medium">
                          {evidenceFiles.length} file(s) selected
                        </span>

                        <span className="text-xs text-muted-foreground">
                          {evidenceFiles
                            .reduce((sum, f) => sum + f.size, 0)
                            .toFixed(2)}{' '}
                          MB total
                        </span>

                        <button
                          type="button"
                          aria-label="Remove all files"
                          onClick={() => {
                            setEvidenceFiles([])
                            setDragging(false)
                          }}
                          className={`relative z-10 grid size-6 place-items-center rounded-full hover:bg-emerald-50 text-emerald-600 ${focusRing}`}
                        >
                          <X aria-hidden className="size-3.5" />
                        </button>
                      </div>

                      <ul className="w-full max-w-xs text-xs text-muted-foreground divide-y divide-border mt-2">
                        {evidenceFiles.map((file, i) => (
                          <li
                            key={i}
                            className="flex justify-between py-1"
                          >
                            <span className="truncate">
                              {file.name}
                            </span>

                            <span className="font-mono tabular-nums">
                              {(file.size / 1024 / 1024).toFixed(2)} MB
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ) : (
                    <>
                      <UploadCloud
                        aria-hidden
                        className="size-8 text-muted-foreground"
                      />

                      <p className="text-sm font-medium text-muted-foreground">
                        Drag and drop your files here
                      </p>

                      <p className="text-xs text-muted-foreground">
                        or{' '}
                        <span className="font-semibold text-primary">
                          click to browse
                        </span>
                      </p>

                      <p className="text-[11px] text-muted-foreground">
                        PDF, JPEG or PNG · Max 10 MB each · Optional
                      </p>

                      <input
                        type="file"
                        multiple
                        aria-label="Upload proof of payment"
                        accept="application/pdf,image/jpeg,image/png"
                        className="absolute inset-0 cursor-pointer opacity-0"
                        onChange={(event) => {
                          acceptFiles(event.target.files)
                        }}
                      />
                    </>
                  )}

                  <p className="text-[11px] text-muted-foreground mt-2">
                    Optional — submit without a receipt if preferred.
                  </p>
                </div>
              </div>
            </div>

            {/* VOUCHER SHORTFALL */}
            {(voucherCheck?.shortfall ?? 0) > 0 ? (
              <p
                role="status"
                className="mt-3 flex items-start gap-2 rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300"
              >
                This batch is above your available voucher by{' '}
                {voucherCheck?.shortfall ?? 0} Espee(s). HQ may hold it
                until your allocation is topped up.
              </p>
            ) : null}

            {/* SUBMIT BUTTON */}
            <button
              type="submit"
              disabled={
                submit.isPending ||
                saveEmail.isPending ||
                !readyToSubmit
              }
              className={`inline-flex w-full items-center justify-center gap-3 mt-3 rounded-2xl bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:bg-primary/90 hover:-translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed ${focusRing}`}
            >
              {submit.isPending ? (
                <span className="flex items-center gap-2 animate-pulse">
                  <LoaderCircle className="size-5 animate-spin" />
                  Submitting…
                </span>
              ) : (
                <span className="flex items-center gap-2">
                  <Send className="size-4" />
                  Submit Payment for Verification
                </span>
              )}
            </button>

            {editingSubmission ? (
              <button
                type="button"
                onClick={cancelRevision}
                className={`mt-3 h-11 rounded-xl border border-border text-sm font-semibold hover:bg-muted ${focusRing}`}
              >
                Cancel correction
              </button>
            ) : null}
          </section>
        </div>
      </form>

      {/* SUBMISSION HISTORY */}
      <SubmissionHistory
        submissions={submissions.data}
        loading={submissions.isPending}
        failed={submissions.isError}
        onRevise={(item) => void beginRevision(item)}
      />

    </PageContainer>
  )
}