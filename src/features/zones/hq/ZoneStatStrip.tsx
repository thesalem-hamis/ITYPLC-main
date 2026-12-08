import { CheckCircle2, MapPinned, PauseCircle, Power, type LucideIcon } from 'lucide-react'

import { NAVY } from '@/features/auth/authStyles'
import type { ZoneSummary } from './zoneData'

type Tone = 'blue' | 'green' | 'amber' | 'rose'

/* Full class strings so Tailwind can see them */
const TONES: Record<Tone, { cell: string; icon: string; dot: string; note: string }> = {
  blue: {
    cell: 'from-blue-50',
    icon: 'bg-blue-100 text-blue-600',
    dot: 'bg-blue-400',
    note: 'text-blue-700/80',
  },
  green: {
    cell: 'from-emerald-50',
    icon: 'bg-emerald-100 text-emerald-600',
    dot: 'bg-emerald-400',
    note: 'text-emerald-700/80',
  },
  amber: {
    cell: 'from-amber-50',
    icon: 'bg-amber-100 text-amber-600',
    dot: 'bg-amber-400',
    note: 'text-amber-700/80',
  },
  rose: {
    cell: 'from-rose-50',
    icon: 'bg-rose-100 text-rose-600',
    dot: 'bg-rose-400',
    note: 'text-rose-700/80',
  },
}

function Cell({
  label,
  value,
  note,
  icon: Icon,
  tone,
}: {
  label: string
  value: string
  note: string
  icon: LucideIcon
  tone: Tone
}) {
  const t = TONES[tone]
  return (
    <div
      className={`flex min-w-0 items-center gap-2.5 bg-gradient-to-br ${t.cell} to-white px-3 py-3 sm:gap-4 sm:px-5 sm:py-4`}
    >
      <span
        aria-hidden
        className={`grid size-9 shrink-0 place-items-center rounded-full sm:size-12 ${t.icon}`}
      >
        <Icon className="size-[17px] sm:size-5" strokeWidth={1.9} />
      </span>
      <div className="min-w-0">
        <dt className="truncate text-[11px] font-medium text-muted-foreground sm:text-sm">{label}</dt>
        <dd
          className="mt-0.5 font-display text-xl leading-none font-bold tracking-tight tabular-nums sm:text-3xl"
          style={{ color: NAVY }}
        >
          {value}
        </dd>
        <dd className={`mt-1 flex items-center gap-1.5 text-[10px] sm:mt-1.5 sm:text-xs ${t.note}`}>
          <span aria-hidden className={`size-1.5 shrink-0 rounded-full ${t.dot}`} />
          <span className="truncate">{note}</span>
        </dd>
      </div>
    </div>
  )
}

/** Zone counts by status, as one joined strip: two across on phones, four from `lg`. */
export function ZoneStatStrip({ rows }: { rows: ZoneSummary[] | undefined }) {
  const total = rows?.length ?? 0
  const count = (status: ZoneSummary['status']) => rows?.filter((row) => row.status === status).length ?? 0
  const share = (n: number) =>
    !rows ? 'Loading…' : total === 0 ? 'No zones yet' : `${Math.round((n / total) * 100)}% of zones`
  const show = (n: number) => (rows ? n.toLocaleString() : '—')
  const delegates = rows?.reduce((sum, row) => sum + row.registered, 0) ?? 0

  return (
    <dl
      aria-busy={!rows}
      className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-4"
    >
      <Cell
        label="Total Zones"
        value={show(total)}
        note={rows ? `${delegates.toLocaleString()} delegates` : 'Loading…'}
        icon={MapPinned}
        tone="blue"
      />
      <Cell
        label="Active Zones"
        value={show(count('active'))}
        note={share(count('active'))}
        icon={CheckCircle2}
        tone="green"
      />
      <Cell
        label="Pending Activation"
        value={show(count('pending'))}
        note={share(count('pending'))}
        icon={PauseCircle}
        tone="amber"
      />
      <Cell
        label="Inactive Zones"
        value={show(count('inactive'))}
        note={share(count('inactive'))}
        icon={Power}
        tone="rose"
      />
    </dl>
  )
}