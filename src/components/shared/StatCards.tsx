import { GlassCard } from './GlassCard'

interface StatCardsProps {
  cards: readonly { label: string; value: string; note: string }[]
}

export function StatCards({ cards }: StatCardsProps) {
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
