import { BadgeCheck, Crown, Hourglass, Users, type LucideIcon } from 'lucide-react'

import { NAVY, PINK, YELLOW, BLUE } from '@/features/auth/authStyles'
import { paymentRate } from '@/features/dashboard/hq/hqMetrics'
import type { HqSummary } from '@/features/dashboard/hq/hqApi'

function Cell({ label, value, note, icon: Icon, dot }: { label: string; value: string; note: string; icon: LucideIcon; dot: string }) {
  return (
    <div className="bg-white px-4 py-4 sm:px-5">
      <div className="flex items-center justify-between gap-3">
        <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
        <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-muted/60 text-muted-foreground">
          <Icon size={15} strokeWidth={1.8} />
        </span>
      </div>
      <dd className="mt-1 font-display text-3xl leading-none font-bold tracking-tight tabular-nums" style={{ color: NAVY }}>
        {value}
      </dd>
      <dd className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: dot }} />
        <span className="truncate">{note}</span>
      </dd>
    </div>
  )
}

/** The same joined strip as the dashboard: no gaps, hairline dividers, no tint. */
export function DelegatesStatStrip({ summary, kingspass }: { summary: HqSummary | undefined; kingspass: number | undefined }) {
  const total = summary?.registered ?? 0
  const paidRate = paymentRate(summary?.paid ?? 0, total)
  const share = (rate: number) => (!summary ? 'Loading…' : total === 0 ? 'No registrations yet' : `${rate}% of delegates`)
  const show = (value: number | undefined) => (value === undefined ? '—' : value.toLocaleString())

  return (
    <dl aria-busy={!summary} className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 xl:grid-cols-4">
      <Cell label="Total Delegates" value={show(summary?.registered)} note={summary ? `Across ${summary.zones.toLocaleString()} zones` : 'Loading…'} icon={Users} dot={BLUE} />
      <Cell label="Paid" value={show(summary?.paid)} note={share(paidRate)} icon={BadgeCheck} dot={NAVY} />
      <Cell label="Unpaid" value={show(summary?.unpaid)} note={share(total === 0 ? 0 : 100 - paidRate)} icon={Hourglass} dot={PINK} />
      <Cell
        label="With KingsPass"
        value={show(kingspass)}
        note={kingspass === undefined ? 'Loading…' : total === 0 ? 'No registrations yet' : `${paymentRate(kingspass, total)}% of delegates`}
        icon={Crown}
        dot={YELLOW}
      />
    </dl>
  )
}
