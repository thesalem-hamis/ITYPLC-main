import { CheckCircle2, Loader2, Mail, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Button } from '@/components/ui/button'

interface Props {
  open: boolean
  eligibleCount: number
  skippedCount: number
  pending: boolean
  error: string | null
  onConfirm: () => void
  onRequestClose: () => void
}

export function SendKingsPassReminderDialog({ open, eligibleCount, skippedCount, pending, error, onConfirm, onRequestClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby="kp-reminder-title"
      onClose={onRequestClose}
      onClick={(e) => { if (e.target === e.currentTarget && !pending) ref.current?.close() }}
      className="m-auto w-[min(94vw,30rem)] rounded-2xl border border-border bg-white p-0 text-[#14172b] shadow-2xl backdrop:bg-slate-950/50 backdrop:backdrop-blur-sm"
    >
      <div className="grid gap-4 p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-600">
              <Mail aria-hidden className="size-5" />
            </span>
            <div>
              <h2 id="kp-reminder-title" className="font-semibold">Send KingsPass Reminder</h2>
              <p className="text-sm text-muted-foreground">
                {eligibleCount === 0
                  ? 'No eligible delegates selected.'
                  : <>Sending to <strong>{eligibleCount}</strong> delegate{eligibleCount !== 1 ? 's' : ''}.</>}
                {skippedCount > 0 && (
                  <span className="ml-1 text-xs text-amber-600">
                    {skippedCount} Zonal Manager{skippedCount !== 1 ? 's' : ''} will be skipped.
                  </span>
                )}
              </p>
            </div>
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label="Close" disabled={pending} onClick={() => ref.current?.close()}>
            <X aria-hidden />
          </Button>
        </div>

        <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3 text-sm text-blue-900 leading-relaxed">
          Each selected delegate will receive an email reminding them to complete their KingsPass account setup and conference payment.
        </div>

        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}

        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" className="h-9 rounded-full px-4" disabled={pending} onClick={() => ref.current?.close()}>
            Cancel
          </Button>
          <Button
            type="button"
            className="h-9 rounded-full bg-blue-600 px-4 text-white hover:bg-blue-700"
            disabled={pending || eligibleCount === 0}
            onClick={onConfirm}
          >
            {pending ? <Loader2 aria-hidden className="animate-spin" /> : <CheckCircle2 aria-hidden />}
            {pending ? 'Sending…' : `Send to ${eligibleCount}`}
          </Button>
        </div>
      </div>
    </dialog>
  )
}
