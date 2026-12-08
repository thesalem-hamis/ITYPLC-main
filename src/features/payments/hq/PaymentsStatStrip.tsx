import { CheckCircle2, Clock3, MapPinned, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import espeesLogo from '@/assets/espees.png'
import { NAVY } from '@/features/auth/authStyles'

type Tone = 'blue' | 'green' | 'amber' | 'violet'

/* Full class strings so Tailwind can see them */
const TONES: Record<Tone, { card: string; tile: string; dot: string; note: string }> = {
  blue: {
    card: 'from-blue-50',
    tile: 'bg-blue-100 text-blue-600',
    dot: 'bg-blue-400',
    note: 'text-blue-700/80',
  },
  green: {
    card: 'from-emerald-50',
    tile: 'bg-emerald-100 text-emerald-600',
    dot: 'bg-emerald-400',
    note: 'text-emerald-700/80',
  },
  amber: {
    card: 'from-amber-50',
    tile: 'bg-amber-100 text-amber-600',
    dot: 'bg-amber-400',
    note: 'text-amber-700/80',
  },
  violet: {
    card: 'from-violet-50',
    tile: 'bg-violet-100 text-violet-600',
    dot: 'bg-violet-400',
    note: 'text-violet-700/80',
  },
}

function Card({
  label,
  value,
  note,
  tone,
  icon: Icon,
}: {
  label: string
  value: ReactNode
  note: string
  tone: Tone
  icon?: LucideIcon
}) {
  const t = TONES[tone]
  return (
    <div
      className={`flex min-w-0 items-center gap-2.5 bg-gradient-to-br ${t.card} to-white px-3 py-3 sm:gap-4 sm:px-5 sm:py-4`}
    >
      <span
        aria-hidden
        className={`grid size-10 shrink-0 place-items-center rounded-xl sm:size-14 sm:rounded-2xl ${t.tile}`}
      >
        {Icon ? (
          <Icon className="size-5 sm:size-7" strokeWidth={1.9} />
        ) : (
          <img src={espeesLogo} alt="" className="size-6 object-contain sm:size-9" />
        )}
      </span>
      <div className="min-w-0">
        <dt className="truncate text-[11px] font-medium text-muted-foreground sm:text-sm">{label}</dt>
        <dd
          className="mt-0.5 truncate font-display text-lg leading-none font-bold tracking-tight tabular-nums sm:text-3xl"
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

interface Props {
  zones: number | undefined
  approved: number | undefined
  pending: number | undefined
  issued: number | undefined
}

/** Four cards joined into one strip, two across on phones and four from `lg`. */
export function PaymentsStatStrip({ zones, approved, pending, issued }: Props) {
  const show = (n: number | undefined) => (n === undefined ? '—' : n.toLocaleString())
  return (
    <dl
      aria-busy={
        zones === undefined || approved === undefined || pending === undefined || issued === undefined
      }
      className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-4"
    >
      <Card label="Total Zones" value={show(zones)} note="Zones receiving Espees" icon={MapPinned} tone="blue" />
      <Card label="Approved Payments" value={show(approved)} note="Batches and top-ups" icon={CheckCircle2} tone="green" />
      <Card
        label="Pending Approvals"
        value={show(pending)}
        note={pending === 0 ? 'All caught up' : 'Waiting for you'}
        icon={Clock3}
        tone="amber"
      />
      <Card label="Total Espees Issued" value={show(issued)} note="Approved to zones" tone="violet" />
    </dl>
  )
}