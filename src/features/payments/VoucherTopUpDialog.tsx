import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { supabase } from '@/lib/supabase'

import { submitZoneRegistrationPayment, uploadPaymentEvidence } from './api'
import { PaymentDialog } from './PaymentDialog'
import { VOUCHER_QUERY_KEY } from './useVoucher'

const fieldClass = 'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  zoneId: string | null | undefined
  userId: string | null | undefined
  onSubmitted: (message: string) => void
}

/** Zone asks HQ to add to its voucher. Nothing changes until HQ confirms the payment. */
export function VoucherTopUpDialog({ open, onOpenChange, zoneId, userId, onSubmitted }: Props) {
  const queryClient = useQueryClient()
  const [amount, setAmount] = useState('')
  const [reference, setReference] = useState('')
  const [evidence, setEvidence] = useState<File | null>(null)
  const [error, setError] = useState<string | null>(null)

  const topUps = useQuery({
    queryKey: ['zone-registration-payments'],
    enabled: open,
    queryFn: async () => {
      const { data, error: queryError } = await supabase.from('zone_registration_payments').select('*').order('submitted_at', { ascending: false })
      if (queryError) throw queryError
      return data
    },
  })

  const submit = useMutation({
    mutationFn: async () => {
      if (!zoneId || !userId) throw new Error('Your account is not assigned to a zone.')
      const value = Number(amount)
      if (!Number.isFinite(value) || value <= 0) throw new Error('Enter a valid payment amount.')
      if (!evidence) throw new Error('Upload payment evidence.')
      const evidencePath = await uploadPaymentEvidence(zoneId, evidence)
      return submitZoneRegistrationPayment({ zoneId, submittedBy: userId, amountReceived: value, reference, evidencePath })
    },
    onSuccess: async () => {
      setAmount('')
      setReference('')
      setEvidence(null)
      setError(null)
      onOpenChange(false)
      onSubmitted('Voucher top-up submitted. HQ must confirm it before your balance changes.')
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['zone-registration-payments'] }),
        queryClient.invalidateQueries({ queryKey: VOUCHER_QUERY_KEY }),
      ])
    },
    onError: (e) => setError(e instanceof Error ? e.message : 'The top-up could not be submitted.'),
  })

  return (
    <PaymentDialog open={open} onOpenChange={onOpenChange} title="Request voucher top-up" description="Send proof of a payment to HQ. Your available voucher only increases after HQ confirms it.">
      <form className="grid gap-3" onSubmit={(event) => { event.preventDefault(); setError(null); submit.mutate() }}>
        <label className="grid gap-1.5 text-sm font-medium">Amount (Espees)
          <input className={fieldClass} type="number" min="0" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">Payment reference
          <input className={fieldClass} maxLength={200} value={reference} onChange={(e) => setReference(e.target.value)} />
        </label>
        <label className="grid gap-1.5 text-sm font-medium">Payment evidence
          <input className={fieldClass} type="file" required accept="application/pdf,image/jpeg,image/png" onChange={(e) => setEvidence(e.target.files?.[0] ?? null)} />
        </label>
        {error ? <p role="alert" className="text-sm text-destructive">{error}</p> : null}
        <button type="submit" disabled={submit.isPending} className="h-11 rounded-xl bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          {submit.isPending ? 'Submitting…' : 'Submit to HQ'}
        </button>
      </form>
      {topUps.data?.length ? (
        <ul className="mt-5 grid gap-1.5 border-t border-border pt-4 text-sm text-muted-foreground">
          {topUps.data.slice(0, 5).map((item) => (
            <li key={item.id}>
              {item.amount_received} Espees · {item.status === 'confirmed' ? 'Confirmed by HQ' : item.status === 'rejected' ? `Rejected${item.rejection_reason ? `: ${item.rejection_reason}` : ''}` : 'Awaiting HQ verification'}
              {item.reference ? ` · ${item.reference}` : ''}
            </li>
          ))}
        </ul>
      ) : null}
    </PaymentDialog>
  )
}
