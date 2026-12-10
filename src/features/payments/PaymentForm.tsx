import { AlertTriangle, CalendarClock, CreditCard, FileText, Link2, LoaderCircle, RotateCcw, Send, UploadCloud, X } from 'lucide-react'
import { useId, useState, type DragEvent } from 'react'

import { formatEspees } from './voucher'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const fieldClass = 'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'
const ACCEPTED = ['application/pdf', 'image/jpeg', 'image/png']

interface Props {
  selectedCount: number
  expectedAmount: number
  amount: string
  onAmountChange: (value: string) => void
  reference: string
  onReferenceChange: (value: string) => void
  evidence: File | null
  onEvidenceChange: (file: File | null) => void
  onFileRejected: (message: string) => void
  submitting: boolean
  revising: boolean
  missingFee: boolean
  missingEmail: boolean
  /** Voucher shortfall for this batch (0 when it fits). Advisory only. */
  voucherShortfall: number
  /** Hard voucher gate: set when HQ has not issued enough voucher spaces. Blocks submit. */
  voucherBlockedReason?: string | null
}

export function PaymentForm(props: Props) {
  const { selectedCount, expectedAmount, amount, reference, evidence, submitting, revising } = props
  const amountId = useId()
  const referenceId = useId()
  const [dragging, setDragging] = useState(false)

  function accept(file: File | undefined) {
    if (!file) return
    if (!ACCEPTED.includes(file.type)) return props.onFileRejected('Upload a PDF, JPEG, or PNG payment proof.')
    if (file.size === 0 || file.size > 10 * 1024 * 1024) return props.onFileRejected('Payment proof must be 10 MB or smaller.')
    props.onEvidenceChange(file)
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setDragging(false)
    accept(event.dataTransfer.files[0])
  }

  const blocked = submitting || selectedCount === 0 || props.missingFee || props.missingEmail || Boolean(props.voucherBlockedReason)

  return (
    <div className="grid gap-4">
      <section aria-label="Payment summary" className="rounded-2xl border border-primary/15 bg-primary/5 p-4 sm:p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold"><CalendarClock aria-hidden className="size-4 text-primary" />Payment Summary</h2>
        <dl className="mt-3 grid grid-cols-3 divide-x divide-border text-sm">
          <div className="pr-3">
            <dt className="text-[11px] text-muted-foreground">Selected Participants</dt>
            <dd className="mt-1 text-lg font-bold tabular-nums">{selectedCount}</dd>
          </div>
          <div className="px-3">
            <dt className="text-[11px] text-muted-foreground">Total Expected</dt>
            <dd className="mt-1 text-lg font-bold tabular-nums">{formatEspees(expectedAmount)}</dd>
          </div>
          <div className="pl-3">
            <dt className="text-[11px] text-muted-foreground">Amount to Pay</dt>
            <dd className="mt-1 text-lg font-bold text-primary tabular-nums">{formatEspees(expectedAmount)}</dd>
          </div>
        </dl>
        {props.voucherShortfall > 0 ? (
          <p role="status" className="mt-3 flex items-start gap-2 rounded-xl bg-amber-500/10 px-3 py-2 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle aria-hidden className="mt-0.5 size-3.5 shrink-0" />
            This batch is {formatEspees(props.voucherShortfall)} above your available voucher. HQ may hold it until your allocation is topped up.
          </p>
        ) : null}
      </section>

      <section aria-label="Payment information" className="grid gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5">
        <h2 className="flex items-center gap-2 text-sm font-semibold"><CreditCard aria-hidden className="size-4 text-primary" />Payment Information</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="grid gap-1.5">
            <label htmlFor={amountId} className="text-xs font-medium">Amount Received (Espees) <span className="text-destructive">*</span></label>
            <input id={amountId} type="number" inputMode="decimal" min="0" step="0.01" required className={fieldClass} placeholder="Enter amount received" value={amount} onChange={(event) => props.onAmountChange(event.target.value)} />
            {expectedAmount > 0 && amount !== String(expectedAmount) ? (
              <button type="button" onClick={() => props.onAmountChange(String(expectedAmount))} className={`w-fit text-[11px] font-semibold text-primary ${focusRing}`}>Use expected total ({expectedAmount})</button>
            ) : null}
          </div>
          <div className="grid gap-1.5">
            <label htmlFor={referenceId} className="text-xs font-medium">Payment Reference (Optional)</label>
            <div className="relative">
              <Link2 aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <input id={referenceId} maxLength={200} className={`${fieldClass} pl-9`} placeholder="e.g. TRX123456789" value={reference} onChange={(event) => props.onReferenceChange(event.target.value)} />
            </div>
          </div>
        </div>

        <div className="grid gap-1.5">
          <span className="text-xs font-medium">Proof of Payment <span className="text-destructive">*</span></span>
          <div
            onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={onDrop}
            className={`relative grid place-items-center gap-1 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition-colors focus-within:border-primary ${dragging ? 'border-primary bg-primary/10' : 'border-border bg-muted/20'}`}
          >
            {evidence ? (
              <div className="flex items-center gap-3 text-sm">
                <FileText aria-hidden className="size-5 text-primary" />
                <span className="max-w-56 truncate font-medium">{evidence.name}</span>
                <span className="text-xs text-muted-foreground">{(evidence.size / 1024 / 1024).toFixed(2)} MB</span>
                <button type="button" aria-label="Remove file" onClick={() => props.onEvidenceChange(null)} className={`relative z-10 grid size-6 place-items-center rounded-full hover:bg-muted ${focusRing}`}><X aria-hidden className="size-3.5" /></button>
              </div>
            ) : (
              <>
                <UploadCloud aria-hidden className="size-8 text-primary" />
                <p className="text-sm font-semibold">Drag and drop your file here</p>
                <p className="text-xs text-muted-foreground">or <span className="font-semibold text-primary">click to browse</span></p>
                <p className="text-[11px] text-muted-foreground">PDF, JPEG or PNG · Max 10 MB</p>
              </>
            )}
            {/* The input covers the zone so click, keyboard and drop all work natively. */}
            {!evidence ? (
              <input
                type="file"
                aria-label="Upload proof of payment"
                accept="application/pdf,image/jpeg,image/png"
                className="absolute inset-0 cursor-pointer opacity-0"
                onChange={(event) => { accept(event.target.files?.[0]); event.target.value = '' }}
              />
            ) : null}
          </div>
        </div>

        {revising ? (
          <p className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300"><RotateCcw aria-hidden className="mt-0.5 size-3.5 shrink-0" />You are correcting a submission. Attach the updated proof before resubmitting.</p>
        ) : null}
        {props.missingFee ? <p role="alert" className="text-xs text-destructive">A selected participant has an unrecognised designation and cannot be submitted until corrected.</p> : null}
        {props.missingEmail ? <p role="alert" className="text-xs text-amber-800 dark:text-amber-300">Add an email for every selected participant so they receive payment updates and their QR ticket.</p> : null}
        {props.voucherBlockedReason ? <p role="alert" className="text-xs text-destructive">{props.voucherBlockedReason}</p> : null}

        <button type="submit" disabled={blocked} className={`inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 text-sm font-semibold text-primary-foreground shadow-sm transition-colors hover:bg-primary/90 disabled:opacity-50 ${focusRing}`}>
          {submitting ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : <Send aria-hidden className="size-4" />}
          {submitting ? 'Submitting…' : revising ? 'Resubmit Correction' : 'Submit Payment for Verification'}
        </button>
      </section>
    </div>
  )
}
