import { cn } from '@/lib/utils'
import { btnDestructive, btnMd, btnOutline } from './buttonStyles'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'

import { PaymentDialog } from '../PaymentDialog'

interface Props {
  title: string
  description: string
  label: string
  placeholder: string
  confirmLabel: string
  /** Runs the action. Throw to keep the dialog open and show the message. */
  onSubmit: (reason: string) => Promise<void>
  onClose: () => void
}

/** Asks HQ for a reason and runs one action with it. Used for returning a batch and rejecting a top-up. */
export function ReasonDialog({ title, description, label, placeholder, confirmLabel, onSubmit, onClose }: Props) {
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  const run = useMutation({
    mutationFn: () => onSubmit(reason.trim()),
    onSuccess: onClose,
    onError: (e) => setError(e instanceof Error ? e.message : 'That could not be completed.'),
  })

  return (
    <PaymentDialog
      open
      onOpenChange={(open) => {
        if (!open && !run.isPending) onClose()
      }}
      title={title}
      description={description}
    >
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          setError(null)
          run.mutate()
        }}
      >
        <label className="grid gap-1.5 text-sm font-medium">
          {label}
          <textarea
            required
            autoFocus
            rows={3}
            maxLength={500}
            placeholder={placeholder}
            value={reason}
            onChange={(event) => setReason(event.target.value)}
            className="rounded-2xl border border-border bg-white px-3.5 py-2.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </label>
        {error ? (
          <p role="alert" className="text-sm font-medium text-destructive">
            {error}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2.5">
          <button type="button" disabled={run.isPending} onClick={onClose} className={cn(btnOutline, btnMd)}>
            Cancel
          </button>
          <button type="submit" disabled={run.isPending || reason.trim().length < 3} className={cn(btnDestructive, btnMd)}>
            {run.isPending ? 'Working…' : confirmLabel}
          </button>
        </div>
      </form>
    </PaymentDialog>
  )
}
