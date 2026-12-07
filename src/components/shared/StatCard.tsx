import type { LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

export type StatTone = 'blue' | 'green' | 'violet' | 'amber' | 'pink'

/* Full class strings (not built dynamically) so Tailwind can see them. */
const tones: Record<StatTone, { card: string; tile: string; label: string }> = {
  blue: {
    card: 'border-blue-500/20 from-blue-500/10',
    tile: 'bg-blue-500/15 text-blue-600 dark:text-blue-300',
    label: 'text-blue-700 dark:text-blue-300',
  },
  green: {
    card: 'border-emerald-500/20 from-emerald-500/10',
    tile: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300',
    label: 'text-emerald-700 dark:text-emerald-300',
  },
  violet: {
    card: 'border-violet-500/20 from-violet-500/10',
    tile: 'bg-violet-500/15 text-violet-600 dark:text-violet-300',
    label: 'text-violet-700 dark:text-violet-300',
  },
  amber: {
    card: 'border-amber-500/25 from-amber-500/10',
    tile: 'bg-amber-500/15 text-amber-600 dark:text-amber-300',
    label: 'text-amber-700 dark:text-amber-300',
  },
  pink: {
    card: 'border-pink-500/20 from-pink-500/10',
    tile: 'bg-pink-500/15 text-pink-600 dark:text-pink-300',
    label: 'text-pink-700 dark:text-pink-300',
  },
}

interface StatCardProps {
  label: string
  value: string | number
  /** Small secondary text beside the value, e.g. "94%" */
  note?: string
  icon: LucideIcon
  tone: StatTone
  className?: string
}

/** A soft tinted KPI card: icon tile, label, big number. Shared by the admin Zones and zone Payments pages. */
export function StatCard({ label, value, note, icon: Icon, tone, className }: StatCardProps) {
  const t = tones[tone]
  return (
    <div
      className={cn(
        'flex items-center gap-4 rounded-2xl border bg-gradient-to-br to-transparent px-4 py-4 sm:px-5',
        t.card,
        className,
      )}
    >
      <span className={cn('grid size-14 shrink-0 place-items-center rounded-2xl', t.tile)}>
        <Icon size={26} strokeWidth={1.9} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className={cn('truncate text-sm font-medium', t.label)}>{label}</p>
        <p className="mt-0.5 flex items-baseline gap-2">
          <span className="font-display text-3xl leading-none font-bold tracking-tight tabular-nums">{value}</span>
          {note ? <span className="text-xs font-medium text-muted-foreground">{note}</span> : null}
        </p>
      </div>
    </div>
  )
}

export function StatCardSkeleton() {
  return <div aria-hidden className="h-[5.5rem] animate-pulse rounded-2xl border border-border bg-muted/50" />
}
