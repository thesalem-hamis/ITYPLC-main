import { cn } from '@/lib/utils'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { FileCheck2, LoaderCircle } from 'lucide-react'
import { useState } from 'react'

import { useAuth } from '@/lib/auth-context'
import { confirmZoneRegistrationPayment, createEvidenceLink } from '../api'
import { PaymentDialog } from '../PaymentDialog'
import { formatEspees } from '../voucher'
import { btnMd, btnOutline, btnPrimary, btnSm } from './buttonStyles'
import { formatDate, formatTime, refreshPaymentData, type PendingTopUp } from './hqPaymentsData'

interface Props {
  item: PendingTopUp
  zoneName: string
  onClose: () => void
  onDone: (message: string) => void
}

/** HQ confirms the money a zone paid, and decides how many Espees that buys. Starts at one Espee per unit paid. */
export function TopUpApproveDialog({ item, zoneName, onClose, onDone }: Props) {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const [espees, setEspees] = useState(String(Math.floor(item.received)))
  const [error, setError] = useState<string | null>(null)
  const count = Number(espees)
  const valid = Number.isInteger(count) && count > 0

  const evidence = useQuery({
    queryKey: ['payment-evidence-link', item.payment.evidence_path],
    queryFn: () => createEvidenceLink(item.payment.evidence_path ?? ''),
    enabled: Boolean(item.payment.evidence_path),
    staleTime: 8 * 60 * 1000,
  })

  const approve = useMutation({
    mutationFn: () => {
      if (!profile?.id) throw new Error('Your administrator session is unavailable.')
      if (!valid) throw new Error('Enter a whole number of Espees greater than zero.')
      return confirmZoneRegistrationPayment(profile.id, item.id, count)
    },
    onSuccess: async () => {
      onDone(`Payment confirmed. ${formatEspees(count)} issued to ${zoneName}.`)
      await refreshPaymentData(queryClient)
      onClose()
    },
    onError: (e) => setError(e instanceof Error ? e.message : 'The payment could not be confirmed.'),
  })

  return (
    <PaymentDialog
      open
      onOpenChange={(open) => {
        if (!open && !approve.isPending) onClose()
      }}
      title="Approve Espee top-up"
      description={`${zoneName} paid ${formatEspees(item.received)} on ${formatDate(item.at)} • ${formatTime(item.at)}.`}
    >
      <form
        className="grid gap-4"
        onSubmit={(event) => {
          event.preventDefault()
          setError(null)
          approve.mutate()
        }}
      >
        {item.reference ? <p className="text-sm"><span className="font-semibold">Reference:</span> {item.reference}</p> : null}

        {evidence.data ? (
          <a href={evidence.data} target="_blank" rel="noreferrer" className={cn(btnOutline, btnSm, 'w-fit')}>
            <FileCheck2 aria-hidden className="size-4" />
            Open payment evidence
          </a>
        ) : evidence.isError ? <p role="alert" className="text-sm text-destructive">The payment evidence link could not be created.</p> : null}

        <label className="grid gap-1.5 text-sm font-medium">
          Espees to issue to {zoneName}
          <input
            type="number"
            min="1"
            step="1"
            required
            value={espees}
            onChange={(event) => setEspees(event.target.value)}
            className="h-11 w-full rounded-xl border border-border bg-white px-3.5 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </label>
        <p className="text-xs text-muted-foreground">Check the proof against the organisation’s account first. Confirming adds these Espees to the zone straight away.</p>

        {error ? <p role="alert" className="text-sm font-medium text-destructive">{error}</p> : null}

        <div className="flex flex-wrap justify-end gap-2.5">
          <button type="button" disabled={approve.isPending} onClick={onClose} className={cn(btnOutline, btnMd)}>Cancel</button>
          <button type="submit" disabled={!valid || approve.isPending} className={cn(btnPrimary, btnMd)}>
            {approve.isPending ? <LoaderCircle aria-hidden className="size-4 animate-spin" /> : null}
            Confirm and issue
          </button>
        </div>
      </form>
    </PaymentDialog>
  )
}
