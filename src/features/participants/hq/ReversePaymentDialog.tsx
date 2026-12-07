import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { reverseRegistrationPayment } from '@/features/allocations/api'
import { COUNTS_QUERY_KEY } from '@/features/dashboard/api'
import { PaymentDialog } from '@/features/payments/PaymentDialog'
import { useAuth } from '@/lib/auth-context'
import type { ParticipantRow } from '../api'

interface Props {
  /** Delegates whose confirmed payment will be reversed. Empty means closed. */
  targets: ParticipantRow[]
  onClose: () => void
  /** Called with a short summary once the reversal finishes */
  onDone: (message: string) => void
}

/** HQ only. Asks for a reason, then reverses each confirmed payment one at a time so a failure never hides the others. */
export function ReversePaymentDialog({ targets, onClose, onDone }: Props) {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const [reason, setReason] = useState('')
  const [error, setError] = useState<string | null>(null)

  const reverse = useMutation({
    mutationFn: async () => {
      if (!profile?.id) throw new Error('Your administrator session is unavailable.')
      const failed: string[] = []
      for (const target of targets) {
        try {
          await reverseRegistrationPayment(profile.id, target.id, reason.trim())
        } catch {
          failed.push(`${target.first_name} ${target.surname}`)
        }
      }
      return { done: targets.length - failed.length, failed }
    },
    onSuccess: async ({ done, failed }) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['participants'] }),
        queryClient.invalidateQueries({ queryKey: ['zone-allocations'] }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
        queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
      ])
      if (failed.length > 0) {
        setError(`${done} reversed. ${failed.length} could not be reversed: ${failed.slice(0, 5).join(', ')}${failed.length > 5 ? '…' : ''}.`)
        return
      }
      setReason('')
      onDone(`Reversed ${done} confirmed ${done === 1 ? 'payment' : 'payments'}.`)
      onClose()
    },
    onError: (e) => setError(e instanceof Error ? e.message : 'The payment could not be reversed.'),
  })

  const many = targets.length > 1
  return (
    <PaymentDialog
      open={targets.length > 0}
      onOpenChange={(open) => {
        if (!open && !reverse.isPending) {
          setError(null)
          onClose()
        }
      }}
      title={many ? `Reverse ${targets.length} payments` : 'Reverse payment'}
      description={
        many
          ? 'These delegates go back to unpaid and the Espees return to their zone. This cannot be undone from here.'
          : `${targets[0]?.first_name ?? ''} ${targets[0]?.surname ?? ''} goes back to unpaid and the Espees return to their zone.`
      }
    >
      <form
        className="grid gap-3"
        onSubmit={(event) => {
          event.preventDefault()
          setError(null)
          reverse.mutate()
        }}
      >
        <label className="grid gap-1.5 text-sm font-medium">
          Reason (kept in the audit trail)
          <textarea
            required
            minLength={3}
            maxLength={500}
            rows={3}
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
          <button type="button" disabled={reverse.isPending} onClick={onClose} className="h-10 rounded-full border border-border bg-white px-5 text-sm font-semibold hover:bg-muted/40 disabled:opacity-50">
            Cancel
          </button>
          <button type="submit" disabled={reverse.isPending || reason.trim().length < 3} className="h-10 rounded-full bg-destructive px-5 text-sm font-semibold text-white hover:bg-destructive/90 disabled:opacity-50">
            {reverse.isPending ? 'Reversing…' : many ? `Reverse ${targets.length} payments` : 'Reverse payment'}
          </button>
        </div>
      </form>
    </PaymentDialog>
  )
}

