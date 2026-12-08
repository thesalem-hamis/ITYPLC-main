import { Loader2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'

import { Button } from '@/components/ui/button'
import type { ParticipantRow } from '@/features/participants/api'

interface ReversePaymentDialogProps {
  row: ParticipantRow | null
  pending: boolean
  error: string | null
  onConfirm: (reason: string) => void
  onClose: () => void
}

/** Replaces the browser prompt: HQ must give a reason before a confirmed payment is reversed. */
export function ReversePaymentDialog({ row, pending, error, onConfirm, onClose }: ReversePaymentDialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const [reason, setReason] = useState('')

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (row && !dialog.open) {
      setReason('')
      dialog.showModal()
    }
    if (!row && dialog.open) dialog.close()
  }, [row])

  return (
    <dialog
      ref={ref}
      aria-labelledby="reverse-payment-title"
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget && !pending) ref.current?.close()
      }}
      className="m-auto w-[min(94vw,28rem)] rounded-2xl border border-border bg-white p-0 text-[#14172b] shadow-2xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm"
    >
      {row ? (
        <form
          method="dialog"
          className="grid gap-4 p-5"
          onSubmit={(event) => {
            event.preventDefault()
            if (reason.trim()) onConfirm(reason.trim())
          }}
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 id="reverse-payment-title" className="font-semibold">Reverse confirmed payment</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                {row.first_name} {row.surname} · {row.zone_name}. The delegate goes back to unpaid and the zone space is released.
              </p>
            </div>
            <Button type="button" variant="ghost" size="icon" aria-label="Close" disabled={pending} onClick={() => ref.current?.close()}>
              <X aria-hidden />
            </Button>
          </div>
          <label className="grid gap-1.5 text-sm font-medium">
            Reason
            <textarea
              required
              rows={3}
              maxLength={500}
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              className="rounded-xl border border-border bg-white px-3 py-2 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
              placeholder="Why is this payment being reversed?"
            />
          </label>
          {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" className="h-9 rounded-full px-4" disabled={pending} onClick={() => ref.current?.close()}>
              Cancel
            </Button>
            <Button type="submit" variant="destructive" className="h-9 rounded-full px-4" disabled={pending || !reason.trim()}>
              {pending ? <Loader2 aria-hidden className="animate-spin" /> : null}
              {pending ? 'Reversing…' : 'Reverse payment'}
            </Button>
          </div>
        </form>
      ) : null}
    </dialog>
  )
}
