// import { useQuery } from '@tanstack/react-query'
// import { BadgeCheck, Hourglass, Users, type LucideIcon } from 'lucide-react'
// // import { FileUp, Globe, Link2 } from 'lucide-react' // Registration Breakdown

// import { BLUE, NAVY, PINK, YELLOW } from '@/features/auth/authStyles'
// import { COUNTS_QUERY_KEY, fetchRegistrationCounts } from './api'
// import { ZoneSummarySkeleton } from './ZoneSummarySkeleton'

// interface StatCardProps {
//   label: string
//   value: string
//   note: string
//   icon: LucideIcon
//   /** Only used for the small status dot beside the note */
//   dot: string
// }

// function StatCard({ label, value, note, icon: Icon, dot }: StatCardProps) {
//   return (
//     <div className="px-4 py-3.5">
//       <div className="flex items-center justify-between gap-3">
//         <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
//         <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted/60 text-muted-foreground">
//           <Icon size={15} strokeWidth={1.8} aria-hidden />
//         </span>
//       </div>
//       <dd className="mt-1 font-display text-3xl leading-none font-bold tracking-tight" style={{ color: NAVY }}>
//         {value}
//       </dd>
//       <dd className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
//         <span aria-hidden className="size-1.5 shrink-0 rounded-full" style={{ backgroundColor: dot }} />
//         {note}
//       </dd>
//     </div>
//   )
// }

// /* ── Registration Breakdown (commented out for now) ──────────────────────────

// const cardClass = 'rounded-2xl border border-border bg-white'

// interface SourceRowProps {
//   label: string
//   count: number
//   total: number
//   icon: LucideIcon
//   color: string
// }

// function SourceRow({ label, count, total, icon: Icon, color }: SourceRowProps) {
//   const share = total > 0 ? (count / total) * 100 : 0

//   return (
//     <li>
//       <div className="flex items-center justify-between gap-3">
//         <span className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
//           <Icon size={15} strokeWidth={1.8} aria-hidden className="shrink-0" />
//           <span className="truncate">{label}</span>
//         </span>
//         <span className="shrink-0 text-xs text-muted-foreground">
//           <span className="font-display text-sm font-bold" style={{ color: NAVY }}>
//             {count}
//           </span>{' '}
//           · {Math.round(share)}%
//         </span>
//       </div>
//       <div
//         role="progressbar"
//         aria-label={label}
//         aria-valuemin={0}
//         aria-valuemax={total}
//         aria-valuenow={count}
//         className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted"
//       >
//         <div
//           className="h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none"
//           style={{ width: `${share}%`, backgroundColor: color }}
//         />
//       </div>
//     </li>
//   )
// }

// ──────────────────────────────────────────────────────────────────────────── */

// export function ZoneSummary() {
//   const counts = useQuery({ queryKey: COUNTS_QUERY_KEY, queryFn: fetchRegistrationCounts })

//   if (counts.isError) {
//     return (
//       <p role="alert" className="text-destructive">
//         The counts could not be loaded.{' '}
//         <button type="button" className="font-semibold underline underline-offset-4" onClick={() => void counts.refetch()}>
//           Try again
//         </button>
//       </p>
//     )
//   }

//   if (counts.isPending) return <ZoneSummarySkeleton />

//   const n = (v: number | undefined) => v ?? 0

//   // Registration Breakdown numbers
//   // const website = n(counts.data?.website)
//   // const link = n(counts.data?.link)
//   // const bulk = n(counts.data?.bulk)
//   // const sourceTotal = website + link + bulk

//   return (
//     <div className="grid gap-6">
//       {/* One connected strip: no gaps, hairline dividers between the three cells */}
//       <dl className="grid divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
//         <StatCard label="Total Registered Delegates" value={String(n(counts.data?.total))} note="All registrations in your zone" icon={Users} dot={BLUE} />
//         <StatCard label="Total Paid" value={String(n(counts.data?.paid))} note="Payment confirmed" icon={BadgeCheck} dot={YELLOW} />
//         <StatCard label="Total Unpaid" value={String(n(counts.data?.unpaid))} note="Payment still outstanding" icon={Hourglass} dot={PINK} />
//       </dl>
//       <dl className="grid divide-y divide-border overflow-hidden rounded-2xl border border-border bg-white sm:grid-cols-3 sm:divide-x sm:divide-y-0">
//         <StatCard label="Approved Spaces" value={String(n(counts.data?.approvedSpaces))} note="Allocated by HQ" icon={Users} dot={BLUE} />
//         <StatCard label="Used Spaces" value={String(n(counts.data?.usedSpaces))} note="Paid delegates" icon={BadgeCheck} dot={YELLOW} />
//         <StatCard label="Remaining Spaces" value={String(n(counts.data?.remainingSpaces))} note={n(counts.data?.remainingSpaces) === 0 ? 'Exhausted — contact HQ' : 'Available for payment confirmation'} icon={Hourglass} dot={n(counts.data?.remainingSpaces) === 0 ? PINK : BLUE} />
//       </dl>

//       {/* Registration Breakdown (commented out for now)
//       <section>
//         <h2 className="mb-2.5 font-display text-base font-bold sm:mb-3 sm:text-lg">Registration Breakdown</h2>
//         <ul className={`${cardClass} grid gap-3.5 px-4 py-3.5`}>
//           <SourceRow label="Website / UI" count={website} total={sourceTotal} icon={Globe} color={BLUE} />
//           <SourceRow label="Registration link" count={link} total={sourceTotal} icon={Link2} color={PINK} />
//           <SourceRow label="Bulk upload" count={bulk} total={sourceTotal} icon={FileUp} color={YELLOW} />
//         </ul>
//       </section>
//       */}
//     </div>
//   )
// }

import { useQuery } from '@tanstack/react-query'
import { ArrowRight, BadgeCheck, Hourglass, Users, type LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/router/paths'
import espeesLogo from '@/assets/espees.png'
import { BLUE, NAVY, PINK } from '@/features/auth/authStyles'
import { COUNTS_QUERY_KEY, fetchRegistrationCounts, fetchZoneDelegateTarget } from './api'
import { ZoneSummarySkeleton } from './ZoneSummarySkeleton'

interface StatCardProps {
  label: string
  value: number
  /** Shown smaller after the value, e.g. " / 1,700" for a delegate target */
  valueSuffix?: string
  note: ReactNode
  /** Pass an icon, or an image (like a logo) to show in the circle instead */
  icon?: LucideIcon
  image?: string
  color?: string
}

/** One cell of the joined stat strip. The strip draws the borders and dividers, so a cell has none of its own. */
function StatCard({ label, value, valueSuffix, note, icon: Icon, image, color }: StatCardProps) {
  return (
    <div className="flex items-start gap-4 bg-card p-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-muted/70" style={{ color }}>
        {image ? (
          <img src={image} alt="" className="size-6 object-contain" />
        ) : (
          Icon && <Icon size={20} strokeWidth={1.8} aria-hidden />
        )}
      </span>
      <dl className="min-w-0 flex-1">
        <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
        <dd className="mt-1 font-display text-3xl leading-none font-bold tracking-tight tabular-nums" style={{ color: NAVY }}>
          {value.toLocaleString()}
          {valueSuffix ? <span className="text-xl font-semibold text-muted-foreground"> {valueSuffix}</span> : null}
        </dd>
        <dd className="mt-2 text-xs text-muted-foreground">{note}</dd>
      </dl>
    </div>
  )
}

export function ZoneSummary() {
  const counts = useQuery({ queryKey: COUNTS_QUERY_KEY, queryFn: fetchRegistrationCounts })
  // Nested under the counts key, so live registration changes refresh this too.
  const delegateTarget = useQuery({
    queryKey: [...COUNTS_QUERY_KEY, 'delegate-target'],
    queryFn: fetchZoneDelegateTarget,
  })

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

  const total = counts.data?.total ?? 0
  const paid = counts.data?.paid ?? 0
  const unpaid = counts.data?.unpaid ?? 0
  const approved = counts.data?.approvedSpaces ?? 0
  const used = counts.data?.usedSpaces ?? 0
  const remaining = counts.data?.remainingSpaces ?? 0
  const share = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0)
  const target = delegateTarget.data ?? null
  const targetPct = target && target > 0 ? (total / target) * 100 : 0
  const targetPctLabel = targetPct >= 10 ? String(Math.round(targetPct)) : String(Math.round(targetPct * 10) / 10)

  return (
    // One rounded frame. The 1px gaps show the border colour through, which gives clean dividers
    // whether the strip is 1, 2 or 4 columns wide.
    <div className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 xl:grid-cols-4">
      <StatCard
        label="Registered"
        value={total}
        valueSuffix={target ? `/ ${target.toLocaleString()}` : undefined}
        note={
          target ? (
            <span className="block">
              <span>{total > target ? `${targetPctLabel}% of delegate target · ${(total - target).toLocaleString()} over target` : `${targetPctLabel}% of delegate target · ${Math.max(target - total, 0).toLocaleString()} to go`}</span>
              <span
                role="progressbar"
                aria-label="Progress to delegate target"
                aria-valuemin={0}
                aria-valuemax={target}
                aria-valuenow={Math.min(total, target)}
                className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-muted"
              >
                <span className="block h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none" style={{ width: `${Math.min(targetPct, 100)}%`, backgroundColor: BLUE }} />
              </span>
            </span>
          ) : (
            'All registrations in your zone'
          )
        }
        icon={Users}
        color={NAVY}
      />
      <StatCard label="Paid" value={paid} note={`${share(paid)}% of registered`} icon={BadgeCheck} color={BLUE} />
      <StatCard label="Unpaid" value={unpaid} note={`${share(unpaid)}% of registered`} icon={Hourglass} color={PINK} />
      <StatCard
        label="Voucher Allocation"
        value={approved}
        image={espeesLogo}
        note={
          <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
            <span>{remaining === 0 ? `${used} used · exhausted, contact HQ` : `${used} used · ${remaining} left`}</span>
            <Link to={paths.zone.payments} className="inline-flex items-center gap-1 font-semibold" style={{ color: BLUE }}>
              View details <ArrowRight size={13} aria-hidden />
            </Link>
          </span>
        }
      />
    </div>
  )
}