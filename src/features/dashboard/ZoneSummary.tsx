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
    { label: 'Total Registered Delegates', value: value(counts.data?.total), note: 'All registrations in your zone' },
    { label: 'Total Paid', value: value(counts.data?.paid), note: 'Payment confirmed' },
    { label: 'Total Unpaid', value: value(counts.data?.unpaid), note: 'Payment still outstanding' },
  ]

  return (
    <div className="grid gap-6">
      <dl className="grid gap-4 sm:grid-cols-3">
        {cards.map((card) => (
          <GlassCard key={card.label}>
            <dt className="text-sm text-muted-foreground">{card.label}</dt>
            <dd className="mt-1 font-display text-4xl font-bold">{card.value}</dd>
            <dd className="mt-1 text-sm text-muted-foreground">{card.note}</dd>
          </GlassCard>
        ))}
      </dl>
      <section>
        <h2 className="mb-4 text-xl font-bold">Registration Breakdown</h2>
        <dl className="grid gap-4 sm:grid-cols-3">
          {[
            { label: 'Registered through website/UI', total: counts.data?.website },
            { label: 'Registered through registration link', total: counts.data?.link },
            { label: 'Registered through bulk upload', total: counts.data?.bulk },
          ].map(({ label, total }) => (
            <GlassCard key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="mt-1 font-display text-3xl font-bold">{value(total)}</dd>
            </GlassCard>
          ))}
        </dl>
      </section>
    </div>
  )
}
