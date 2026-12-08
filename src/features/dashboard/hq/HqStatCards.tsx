import { BadgeCheck, Hourglass, Users, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/router/paths'
import espeesLogo from '@/assets/espees.png'
import { cn } from '@/lib/utils'
import type { HqSummary } from './hqApi'
import { paymentRate } from './hqMetrics'
import { panelLinkClass } from './PanelHeading'

interface CellProps {
  label: string
  value: string
  note: string
  /** Either a Lucide icon or an image such as the Espees logo */
  icon?: LucideIcon
  image?: string
  /** Background and icon colour of the circle */
  tint: string
  action?: { to: string; label: string }
}

function Cell({ label, value, note, icon: Icon, image, tint, action }: CellProps) {
  return (
    <li className="flex min-w-0 items-start gap-2.5 bg-white p-3 sm:gap-3 sm:p-4">
      <span aria-hidden className={cn('grid size-9 shrink-0 place-items-center rounded-full sm:size-10', tint)}>
        {image ? (
          <img src={image} alt="" className="size-4 object-contain sm:size-5" />
        ) : Icon ? (
          <Icon className="size-4 sm:size-5" />
        ) : null}
      </span>
      <div className="min-w-0">
        <p className="truncate text-[11px] font-medium text-muted-foreground sm:text-xs">{label}</p>
        <p className="mt-1 truncate text-xl font-bold tabular-nums sm:text-2xl">{value}</p>
        <p className="mt-1 text-[10px] leading-snug text-muted-foreground sm:text-xs">{note}</p>
        {action ? (
          <Link to={action.to} className={`${panelLinkClass} mt-1 inline-block`}>
            {action.label} →
          </Link>
        ) : null}
      </div>
    </li>
  )
}

interface Props {
  summary: HqSummary | undefined
  /** Total Espees confirmed by HQ */
  espeesPaid: number | undefined
}

/** One connected strip: no gaps, hairline dividers between the cells. Two across on phones, four from `xl`. */
export function HqStatCards({ summary, espeesPaid }: Props) {
  const total = summary?.registered ?? 0
  const paidRate = paymentRate(summary?.paid ?? 0, total)
  const share = (rate: number) => (summary ? (total === 0 ? 'No registrations yet' : `${rate}% of registered`) : 'Loading…')
  const show = (value: number | undefined) => (value === undefined ? '—' : value.toLocaleString())

  return (
    <ul aria-busy={!summary} className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border xl:grid-cols-4">
      <Cell label="Total Registered" value={show(summary?.registered)} note={summary ? `Across ${summary.zones.toLocaleString()} zones` : 'Loading…'} icon={Users} tint="bg-primary/10 text-primary" />
      <Cell label="Paid" value={show(summary?.paid)} note={share(paidRate)} icon={BadgeCheck} tint="bg-emerald-50 text-emerald-600" />
      <Cell label="Unpaid" value={show(summary?.unpaid)} note={share(total === 0 ? 0 : 100 - paidRate)} icon={Hourglass} tint="bg-amber-50 text-amber-600" />
      <Cell label="Total Espees Paid" value={show(espeesPaid)} note="Confirmed by HQ" image={espeesLogo} tint="bg-sky-50" action={{ to: paths.admin.payments, label: 'View details' }} />
    </ul>
  )
}