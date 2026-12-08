import { ChartPie, Clock, CreditCard, FileUp, UserPlus, Wallet, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Cell, Pie, PieChart } from 'recharts'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart'
import { BLUE, NAVY, PINK, YELLOW } from '@/features/auth/authStyles'
import { cn } from '@/lib/utils'
import type { ActivityKind, HqActivity, HqSummary } from './hqApi'
import { paymentRate, relativeTime } from './hqMetrics'

const SLICE_COLORS = [PINK, BLUE, YELLOW, NAVY]
const ACTIVITY_LIMIT = 5

interface PanelState {
  summary: HqSummary | undefined
  loading: boolean
  failed: boolean
}

interface Slice {
  name: string
  count: number
  color: string
}

/** Shared card shell. Height follows the content, so each card ends where its own content ends. */
function HqCard({ id, icon: Icon, title, children }: { id: string; icon: LucideIcon; title: string; children: ReactNode }) {
  return (
    <Card role="region" aria-labelledby={id} className="gap-3 rounded-2xl py-4 shadow-none">
      <CardHeader className="px-4">
        <CardTitle id={id} role="heading" aria-level={2} className="flex items-center gap-2 font-display text-base">
          <Icon size={17} aria-hidden style={{ color: BLUE }} />
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="px-4">{children}</CardContent>
    </Card>
  )
}

function Status({ loading, failed, message }: { loading: boolean; failed: boolean; message: string }) {
  if (failed) return <p role="alert" className="text-sm text-destructive">{message}</p>
  if (loading) return <p className="text-sm text-muted-foreground">Loading…</p>
  return null
}

/** Donut with the figure in the middle and a compact legend underneath. */
function Donut({
  slices,
  centerValue,
  centerLabel,
  legendValue,
}: {
  slices: Slice[]
  centerValue: string
  centerLabel: string
  legendValue: (slice: Slice) => string
}) {
  return (
    <div className="grid gap-3">
      <div className="relative mx-auto size-44">
        <ChartContainer config={{}} className="aspect-square size-44">
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent nameKey="name" hideLabel />} />
            <Pie data={slices} dataKey="count" nameKey="name" innerRadius={58} outerRadius={82} strokeWidth={2}>
              {slices.map((slice) => (
                <Cell key={slice.name} fill={slice.color} />
              ))}
            </Pie>
          </PieChart>
        </ChartContainer>
        <div className="pointer-events-none absolute inset-0 grid place-content-center text-center">
          <span className="font-display text-3xl font-bold tabular-nums" style={{ color: NAVY }}>{centerValue}</span>
          <span className="text-xs text-muted-foreground">{centerLabel}</span>
        </div>
      </div>
      <ul className="grid gap-2 text-xs">
        {slices.map((slice) => (
          <li key={slice.name} className="flex items-center gap-2">
            <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ backgroundColor: slice.color }} />
            <span className="min-w-0 flex-1 truncate text-muted-foreground" title={slice.name}>{slice.name}</span>
            <span className="font-semibold tabular-nums">{legendValue(slice)}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

/** Registered delegates by designation: the three largest groups, then "Others". */
export function DesignationBreakdown({ summary, loading, failed }: PanelState) {
  const total = summary?.registered ?? 0
  const top = (summary?.categories ?? []).slice(0, 3)
  const others = Math.max(total - top.reduce((sum, item) => sum + item.count, 0), 0)
  const slices: Slice[] = [
    ...top.map((item) => ({ name: item.label, count: item.count })),
    ...(others > 0 ? [{ name: 'Others', count: others }] : []),
  ].map((slice, i) => ({ ...slice, color: SLICE_COLORS[i % SLICE_COLORS.length] }))

  return (
    <HqCard id="breakdown-heading" icon={ChartPie} title="Designation Breakdown">
      <Status loading={loading} failed={failed} message="Designation figures could not be loaded." />
      {summary && total === 0 ? <p className="text-sm text-muted-foreground">No registrations yet.</p> : null}
      {summary && total > 0 ? (
        <Donut
          slices={slices}
          centerValue={total.toLocaleString()}
          centerLabel="Total"
          legendValue={(slice) => `${((slice.count / total) * 100).toFixed(1)}%`}
        />
      ) : null}
    </HqCard>
  )
}

export function PaymentOverview({ summary, loading, failed }: PanelState) {
  const paid = summary?.paid ?? 0
  const unpaid = summary?.unpaid ?? 0
  const rate = paymentRate(paid, paid + unpaid)
  const slices: Slice[] = [
    { name: 'Paid', count: paid, color: NAVY },
    { name: 'Unpaid', count: unpaid, color: PINK },
  ]

  return (
    <HqCard id="payment-heading" icon={Wallet} title="Payment Overview">
      <Status loading={loading} failed={failed} message="Payment figures could not be loaded." />
      {summary && paid + unpaid === 0 ? <p className="text-sm text-muted-foreground">No payments yet.</p> : null}
      {summary && paid + unpaid > 0 ? (
        <Donut
          slices={slices}
          centerValue={`${rate}%`}
          centerLabel="Paid"
          legendValue={(slice) => slice.count.toLocaleString()}
        />
      ) : null}
    </HqCard>
  )
}

const ICON: Record<ActivityKind, LucideIcon> = { registration: UserPlus, payment: CreditCard, upload: FileUp }

export function RecentActivity({ items, loading, failed }: { items: HqActivity[] | undefined; loading: boolean; failed: boolean }) {
  const shown = items?.slice(0, ACTIVITY_LIMIT)

  return (
    <HqCard id="activity-heading" icon={Clock} title="Recent Activity">
      <Status loading={loading} failed={failed} message="Recent activity could not be loaded." />
      {shown && shown.length === 0 ? <p className="text-sm text-muted-foreground">Nothing has happened yet.</p> : null}
      {shown && shown.length > 0 ? (
        <ol className="grid pb-2">
          {shown.map((item, index) => {
            const Icon = ICON[item.kind]
            return (
              <li
                key={item.id}
                className={cn(
                  'relative pb-7 pl-11 last:pb-0',
                  index < shown.length - 1 && 'before:absolute before:top-9 before:bottom-1 before:left-4 before:w-px before:bg-border',
                )}
              >
                <span aria-hidden className="absolute top-0 left-0 grid size-8 place-items-center rounded-full bg-muted/60 text-muted-foreground">
                  <Icon size={15} strokeWidth={1.8} />
                </span>
                <p className="text-sm leading-snug font-medium break-words" style={{ color: NAVY }}>{item.text}</p>
                <p className="mt-0.5 text-xs text-muted-foreground"><time dateTime={item.at}>{relativeTime(item.at)}</time></p>
              </li>
            )
          })}
        </ol>
      ) : null}
    </HqCard>
  )
}