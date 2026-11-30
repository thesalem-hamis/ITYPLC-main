import { useQuery } from '@tanstack/react-query'
import { GlassCard } from '@/components/shared/GlassCard'
import { COUNTS_QUERY_KEY, fetchRegistrationCounts } from './api'

export function ZoneSummary() {
  const counts = useQuery({ queryKey: COUNTS_QUERY_KEY, queryFn: fetchRegistrationCounts })

  if (counts.isError) {
    return (
      <p role="alert" className="text-destructive">
        The counts could not be loaded.{' '}
        <button type="button" className="font-semibold underline underline-offset-4" onClick={() => void counts.refetch()}>
          Try again
        </button>
      </p>
    )
  }

  const value = (n: number | undefined) => (counts.isPending ? '…' : String(n ?? 0))
  const cards = [
    { label: 'Registered participants', value: value(counts.data?.total), note: 'Paid and unpaid together' },
    { label: 'Paid', value: value(counts.data?.paid), note: 'Confirmed by your zone' },
    { label: 'Unpaid', value: value(counts.data?.unpaid), note: 'Still to be confirmed' },
    { label: 'Registered online', value: value(counts.data?.online), note: 'Through the public form' },
    { label: 'Uploaded in bulk', value: value(counts.data?.bulk), note: 'From CSV files' },
  ]

  return (
    <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {cards.map((card) => (
        <GlassCard key={card.label}>
          <dt className="text-sm text-muted-foreground">{card.label}</dt>
          <dd className="mt-1 font-display text-4xl font-bold">{card.value}</dd>
          <dd className="mt-1 text-sm text-muted-foreground">{card.note}</dd>
        </GlassCard>
      ))}
    </dl>
  )
}
