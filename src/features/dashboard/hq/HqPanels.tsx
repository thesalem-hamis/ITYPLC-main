import { Clock, CreditCard, FileUp, PieChart, UserPlus, Wallet, type LucideIcon } from 'lucide-react'

import { BLUE, NAVY, PINK, YELLOW } from '@/features/auth/authStyles'
import { cn } from '@/lib/utils'
import type { ActivityKind, HqActivity, HqSummary } from './hqApi'
import { paymentRate, relativeTime } from './hqMetrics'
import { PanelHeading, panelClass } from './PanelHeading'

const SLICE_COLORS = [PINK, BLUE, YELLOW, NAVY]

interface PanelState {
  summary: HqSummary | undefined
  loading: boolean
  failed: boolean
}

function Status({ loading, failed, message }: { loading: boolean; failed: boolean; message: string }) {
  if (failed) return <p role="alert" className="mt-5 text-sm text-destructive">{message}</p>
  if (loading) return <p className="mt-5 text-sm text-muted-foreground">Loading…</p>
  return null
}

/** A ring of equal thickness with the total in the middle, used by both rings below. */
function Ring({ children, label, segments }: { children: React.ReactNode; label: string; segments: { value: number; color: string }[] }) {
  const R = 52
  const C = 2 * Math.PI * R
  const total = segments.reduce((sum, s) => sum + s.value, 0)
  let offset = 0

  return (
    <div className="relative mx-auto size-44 sm:size-48">
      <svg viewBox="0 0 140 140" role="img" aria-label={label} className="size-full -rotate-90">
        <circle cx="70" cy="70" r={R} fill="none" strokeWidth="16" className="stroke-muted" />
        {total > 0
          ? segments.map((segment) => {
              const length = (segment.value / total) * C
              const dash = Math.max(length - (segments.length > 1 ? 2 : 0), 0)
              const circle = <circle key={segment.color + offset} cx="70" cy="70" r={R} fill="none" strokeWidth="16" stroke={segment.color} strokeDasharray={`${dash} ${C - dash}`} strokeDashoffset={-offset} />
              offset += length
              return circle
            })
          : null}
      </svg>
      <div className="absolute inset-0 grid place-content-center text-center">{children}</div>
    </div>
  )
}

function Legend({ rows }: { rows: { label: string; color: string; value: string }[] }) {
  return (
    <ul className="mt-5 grid gap-2.5 border-t border-border pt-4 text-sm">
      {rows.map((row) => (
        <li key={row.label} className="flex items-center gap-2.5">
          <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ backgroundColor: row.color }} />
          <span className="min-w-0 truncate text-muted-foreground" title={row.label}>{row.label}</span>
          <span className="ml-auto pl-3 font-semibold tabular-nums">{row.value}</span>
        </li>
      ))}
    </ul>
  )
}

/** Registered delegates by designation: the three largest groups, then "Others". */
export function DesignationBreakdown({ summary, loading, failed }: PanelState) {
  const total = summary?.registered ?? 0
  const top = (summary?.categories ?? []).slice(0, 3)
  const others = Math.max(total - top.reduce((sum, item) => sum + item.count, 0), 0)
  const slices = [...top, ...(others > 0 ? [{ label: 'Others', count: others }] : [])]

  return (
    <section aria-labelledby="breakdown-heading" className={panelClass}>
      <PanelHeading id="breakdown-heading" icon={PieChart} title="Designation Breakdown" />
      <Status loading={loading} failed={failed} message="Designation figures could not be loaded." />
      {summary && total === 0 ? <p className="mt-5 text-sm text-muted-foreground">No registrations yet.</p> : null}
      {summary && total > 0 ? (
        <div className="mt-5">
          <Ring label={`Registered delegates by designation: ${slices.map((s) => `${s.label} ${s.count}`).join(', ')}`} segments={slices.map((s, i) => ({ value: s.count, color: SLICE_COLORS[i] }))}>
            <span className="text-2xl font-bold tabular-nums">{total.toLocaleString()}</span>
            <span className="text-xs text-muted-foreground">Total</span>
          </Ring>
          <Legend rows={slices.map((s, i) => ({ label: s.label, color: SLICE_COLORS[i], value: `${((s.count / total) * 100).toFixed(1)}%` }))} />
        </div>
      ) : null}
    </section>
  )
}

export function PaymentOverview({ summary, loading, failed }: PanelState) {
  const paid = summary?.paid ?? 0
  const unpaid = summary?.unpaid ?? 0
  const rate = paymentRate(paid, paid + unpaid)

  return (
    <section aria-labelledby="payment-heading" className={panelClass}>
      <PanelHeading id="payment-heading" icon={Wallet} title="Payment Overview" />
      <Status loading={loading} failed={failed} message="Payment figures could not be loaded." />
      {summary ? (
        <div className="mt-5">
          <Ring label={`${rate} percent of registered delegates have paid`} segments={[{ value: paid, color: NAVY }, { value: unpaid, color: PINK }]}>
            <span className="text-2xl font-bold tabular-nums">{rate}%</span>
            <span className="text-xs text-muted-foreground">Paid</span>
          </Ring>
          <Legend
            rows={[
              { label: 'Paid delegates', color: NAVY, value: paid.toLocaleString() },
              { label: 'Unpaid delegates', color: PINK, value: unpaid.toLocaleString() },
            ]}
          />
        </div>
      ) : null}
    </section>
  )
}

const ICON: Record<ActivityKind, LucideIcon> = { registration: UserPlus, payment: CreditCard, upload: FileUp }

export function RecentActivity({ items, loading, failed }: { items: HqActivity[] | undefined; loading: boolean; failed: boolean }) {
  return (
    <section aria-labelledby="activity-heading" className={panelClass}>
      <PanelHeading id="activity-heading" icon={Clock} title="Recent Activity" />
      <Status loading={loading} failed={failed} message="Recent activity could not be loaded." />
      {items && items.length === 0 ? <p className="mt-5 text-sm text-muted-foreground">Nothing has happened yet.</p> : null}
      {items && items.length > 0 ? (
        <ol className="mt-5 grid">
          {items.map((item, index) => {
            const Icon = ICON[item.kind]
            return (
              <li key={item.id} className={cn('relative pb-5 pl-12 last:pb-0', index < items.length - 1 && 'before:absolute before:top-10 before:bottom-1 before:left-[17px] before:w-px before:bg-border')}>
                <span aria-hidden className="absolute top-0 left-0 grid size-9 place-items-center rounded-full bg-primary/10 text-primary">
                  <Icon size={16} strokeWidth={1.8} />
                </span>
                <p className="text-sm leading-snug font-medium break-words">{item.text}</p>
                <p className="mt-0.5 text-xs text-muted-foreground"><time dateTime={item.at}>{relativeTime(item.at)}</time></p>
              </li>
            )
          })}
        </ol>
      ) : null}
    </section>
  )
}