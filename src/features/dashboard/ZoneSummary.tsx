import { useQuery } from '@tanstack/react-query'
import { BadgeCheck, Hourglass, Users, type LucideIcon } from 'lucide-react'
// import { FileUp, Globe, Link2 } from 'lucide-react' // Registration Breakdown

import { BLUE, NAVY, PINK, YELLOW } from '@/features/auth/authStyles'
import { COUNTS_QUERY_KEY, fetchRegistrationCounts } from './api'
import { ZoneSummarySkeleton } from './ZoneSummarySkeleton'

interface StatCardProps {
  label: string
  value: string
  note: string
  icon: LucideIcon
  /** Only used for the small status dot beside the note */
  dot: string
}

function StatCard({ label, value, note, icon: Icon, dot }: StatCardProps) {
  return (
    <div className="px-4 py-3.5">
      <div className="flex items-center justify-between gap-3">
        <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted/60 text-muted-foreground">
          <Icon size={15} strokeWidth={1.8} aria-hidden />
        </span>
      </div>
      <dd className="mt-1 font-display text-3xl leading-none font-bold tracking-tight" style={{ color: NAVY }}>
        {value}
      </dd>
      <dd className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
        <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: dot }} />
        {note}
      </dd>
    </div>
  )
}

/* ── Registration Breakdown (commented out for now) ──────────────────────────

const cardClass = 'rounded-2xl border border-border bg-white'

interface SourceRowProps {
  label: string
  count: number
  total: number
  icon: LucideIcon
  color: string
}

function SourceRow({ label, count, total, icon: Icon, color }: SourceRowProps) {
  const share = total > 0 ? (count / total) * 100 : 0

  return (
    <li>
      <div className="flex items-center justify-between gap-3">
        <span className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
          <Icon size={15} strokeWidth={1.8} aria-hidden className="shrink-0" />
          <span className="truncate">{label}</span>
        </span>
        <span className="shrink-0 text-xs text-muted-foreground">
          <span className="font-display text-sm font-bold" style={{ color: NAVY }}>
            {count}
          </span>{' '}
          · {Math.round(share)}%
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={count}
        className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
      >
        <div
          className="h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
          style={{ width: `${share}%`, backgroundColor: color }}
        />
      </div>
    </li>
  )
}

──────────────────────────────────────────────────────────────────────────── */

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

  if (counts.isPending) return <ZoneSummarySkeleton />

  const n = (v: number | undefined) => v ?? 0

  // Registration Breakdown numbers
  // const website = n(counts.data?.website)
  // const link = n(counts.data?.link)
  // const bulk = n(counts.data?.bulk)
  // const sourceTotal = website + link + bulk

  return (
    <div className="grid gap-6">
      {/* One connected strip: no gaps, hairline dividers between the three cells */}
      <dl className="grid divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <StatCard label="Total Registered Delegates" value={String(n(counts.data?.total))} note="All registrations in your zone" icon={Users} dot={BLUE} />
        <StatCard label="Total Paid" value={String(n(counts.data?.paid))} note="Payment confirmed" icon={BadgeCheck} dot={YELLOW} />
        <StatCard label="Total Unpaid" value={String(n(counts.data?.unpaid))} note="Payment still outstanding" icon={Hourglass} dot={PINK} />
      </dl>
      <dl className="grid divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        <StatCard label="Approved Spaces" value={String(n(counts.data?.approvedSpaces))} note="Allocated by HQ" icon={Users} dot={BLUE} />
        <StatCard label="Used Spaces" value={String(n(counts.data?.usedSpaces))} note="Paid delegates" icon={BadgeCheck} dot={YELLOW} />
        <StatCard label="Remaining Spaces" value={String(n(counts.data?.remainingSpaces))} note={n(counts.data?.remainingSpaces) === 0 ? 'Exhausted — contact HQ' : 'Available for payment confirmation'} icon={Hourglass} dot={n(counts.data?.remainingSpaces) === 0 ? PINK : BLUE} />
      </dl>

      {/* Registration Breakdown (commented out for now)
      <section>
        <h2 className="mb-2.5 font-display text-base font-bold sm:mb-3 sm:text-lg">Registration Breakdown</h2>
        <ul className={`${cardClass} grid gap-3.5 px-4 py-3.5`}>
          <SourceRow label="Website / UI" count={website} total={sourceTotal} icon={Globe} color={BLUE} />
          <SourceRow label="Registration link" count={link} total={sourceTotal} icon={Link2} color={PINK} />
          <SourceRow label="Bulk upload" count={bulk} total={sourceTotal} icon={FileUp} color={YELLOW} />
        </ul>
      </section>
      */}
    </div>
  )
}