// import { Clock3, Info } from 'lucide-react'
// import type { ReactNode } from 'react'

// import espeesLogo from '@/assets/espees.png'
// import { formatEspees, type VoucherSummary } from './voucher'

// const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

// /** The espees logo, sized to sit where the card icons go. */
// function EspeesIcon() {
//   return <img src={espeesLogo} alt="" className="size-5 object-contain" />
// }

// /**
//  * One cell of the joined strip. The strip draws the outer border and the dividers, so a cell has none of
//  * its own. It sits on a solid card background, with the tint laid over it, so the divider colour behind the
//  * 1px gaps never shows through the tint.
//  */
// function StatCard({ tint, icon, label, hint, value, children }: {
//   tint?: string
//   icon: ReactNode
//   label: ReactNode
//   hint?: string
//   value: string
//   children?: ReactNode
// }) {
//   return (
//     <article className="relative bg-card p-4">
//       {tint ? <span aria-hidden className={`pointer-events-none absolute inset-0 ${tint}`} /> : null}
//       <div className="relative flex items-start gap-3">
//         <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-background/70 shadow-sm" aria-hidden>{icon}</div>
//         <div className="min-w-0 flex-1">
//           <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
//             {label}
//           </p>
//           <p className="mt-0.5 truncate text-xl font-bold tabular-nums" title={hint}>{value}</p>
//         </div>
//       </div>
//       <div className="relative">{children}</div>
//     </article>
//   )
// }

// /** Four-card voucher strip, joined into one frame. HQ can render it with a roll-up from totalVoucher(). */
// export function VoucherStatCards({ voucher, loading = false }: { voucher: VoucherSummary | undefined; loading?: boolean }) {
//   const pending = loading || !voucher
//   const v = voucher
//   const ratio = v?.remainingRatio ?? 0

//   return (
//     // One rounded frame. The 1px gaps show the border colour through, which gives clean dividers
//     // whether the strip is 1, 2 or 4 columns wide.
//     <section
//       aria-label="Voucher overview"
//       className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 xl:grid-cols-4"
//     >
//       <StatCard
//         icon={<EspeesIcon />}
//         label={
//           <>
//             Available Voucher
//             <span title="HQ-approved allocation minus fees committed to pending submissions and fees already approved.">
//               <Info aria-label="How the voucher balance is calculated" className="size-3.5" />
//             </span>
//           </>
//         }
//         value={pending ? '—' : formatEspees(Math.max(v!.available, 0))}
//       >
//         <div
//           role="progressbar"
//           aria-label="Voucher remaining"
//           aria-valuemin={0}
//           aria-valuemax={100}
//           aria-valuenow={Math.round(ratio * 100)}
//           className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
//         >
//           <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-500" style={{ width: `${ratio * 100}%` }} />
//         </div>
//         <p className={`mt-1.5 text-[11px] ${v?.overcommitted ? 'font-semibold text-destructive' : 'text-muted-foreground'}`}>
//           {pending
//             ? 'Loading…'
//             : v!.overcommitted
//               ? `Over-committed by ${formatEspees(Math.abs(v!.available))}`
//               : `Remaining: ${v!.available.toLocaleString()} / ${v!.allocated.toLocaleString()}`}
//         </p>
//       </StatCard>

//       <StatCard
//         tint="bg-primary/5"
//         icon={<EspeesIcon />}
//         label="Submitted for Verification"
//         value={pending ? '—' : formatEspees(v!.committed)}
//       >
//         <p className="mt-3 text-[11px] text-muted-foreground">{pending ? 'Loading…' : `${plural(v!.pendingCount, 'submission')} pending`}</p>
//       </StatCard>

//       <StatCard
//         tint="bg-emerald-500/5"
//         icon={<EspeesIcon />}
//         label="Approved"
//         value={pending ? '—' : formatEspees(v!.consumed)}
//       >
//         <p className="mt-3 text-[11px] text-muted-foreground">{pending ? 'Loading…' : `Across ${plural(v!.confirmedCount, 'submission')}`}</p>
//       </StatCard>

//       <StatCard
//         tint="bg-orange-500/5"
//         icon={<Clock3 className="size-5 text-orange-500" />}
//         label="Pending Submissions"
//         value={pending ? '—' : String(v!.pendingCount)}
//       >
//         <p className="mt-3 text-[11px] text-muted-foreground">
//           {pending ? 'Loading…' : v!.correctionCount > 0 ? `${v!.correctionCount} need your correction` : 'Awaiting HQ review'}
//         </p>
//       </StatCard>
//     </section>
//   )
// }

import { Clock3, Info } from 'lucide-react'
import type { ReactNode } from 'react'

import espeesLogo from '@/assets/espees.png'
import { formatEspees, type VoucherSummary } from './voucher'

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

/** The espees logo, sized to sit where the card icons go. */
function EspeesIcon() {
  return <img src={espeesLogo} alt="" className="size-5 object-contain" />
}

/**
 * One cell of the joined strip. The strip draws the outer border and the dividers, so a cell has none of
 * its own. It sits on a solid card background, with the tint laid over it, so the divider colour behind the
 * 1px gaps never shows through the tint.
 */
function StatCard({ tint, icon, label, hint, value, children }: {
  tint?: string
  icon: ReactNode
  label: ReactNode
  hint?: string
  value: string
  children?: ReactNode
}) {
  return (
    <article className="relative min-w-0 bg-card p-3 sm:p-4">
      {tint ? <span aria-hidden className={`pointer-events-none absolute inset-0 ${tint}`} /> : null}
      <div className="relative flex flex-col items-start gap-2 sm:flex-row sm:gap-3">
        <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-background/70 shadow-sm" aria-hidden>{icon}</div>
        <div className="w-full min-w-0 sm:flex-1">
          <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            {label}
          </p>
          <p className="mt-0.5 truncate text-lg font-bold sm:text-xl tabular-nums" title={hint}>{value}</p>
        </div>
      </div>
      <div className="relative">{children}</div>
    </article>
  )
}

/** Four-card voucher strip, joined into one frame. HQ can render it with a roll-up from totalVoucher(). */
export function VoucherStatCards({ voucher, loading = false }: { voucher: VoucherSummary | undefined; loading?: boolean }) {
  const pending = loading || !voucher
  const v = voucher
  const ratio = v?.remainingRatio ?? 0

  return (
    // One rounded frame. The 1px gaps show the border colour through, which gives clean dividers
    // whether the strip is 1, 2 or 4 columns wide.
    <section
      aria-label="Voucher overview"
      className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border xl:grid-cols-4"
    >
      <StatCard
        icon={<EspeesIcon />}
        label={
          <>
            Available Voucher
            <span title="HQ-approved allocation minus fees committed to pending submissions and fees already approved.">
              <Info aria-label="How the voucher balance is calculated" className="size-3.5" />
            </span>
          </>
        }
        value={pending ? '—' : formatEspees(Math.max(v!.available, 0))}
      >
        <div
          role="progressbar"
          aria-label="Voucher remaining"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={Math.round(ratio * 100)}
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-500" style={{ width: `${ratio * 100}%` }} />
        </div>
        <p className={`mt-1.5 text-[11px] ${v?.overcommitted ? 'font-semibold text-destructive' : 'text-muted-foreground'}`}>
          {pending
            ? 'Loading…'
            : v!.overcommitted
              ? `Over-committed by ${formatEspees(Math.abs(v!.available))}`
              : `Remaining: ${v!.available.toLocaleString()} / ${v!.allocated.toLocaleString()}`}
        </p>
      </StatCard>

      <StatCard
        tint="bg-primary/5"
        icon={<EspeesIcon />}
        label="Submitted for Verification"
        value={pending ? '—' : formatEspees(v!.committed)}
      >
        <p className="mt-3 text-[11px] text-muted-foreground">{pending ? 'Loading…' : `${plural(v!.pendingCount, 'submission')} pending`}</p>
      </StatCard>

      <StatCard
        tint="bg-emerald-500/5"
        icon={<EspeesIcon />}
        label="Approved"
        value={pending ? '—' : formatEspees(v!.consumed)}
      >
        <p className="mt-3 text-[11px] text-muted-foreground">{pending ? 'Loading…' : `Across ${plural(v!.confirmedCount, 'submission')}`}</p>
      </StatCard>

      <StatCard
        tint="bg-orange-500/5"
        icon={<Clock3 className="size-5 text-orange-500" />}
        label="Pending Submissions"
        value={pending ? '—' : String(v!.pendingCount)}
      >
        <p className="mt-3 text-[11px] text-muted-foreground">
          {pending ? 'Loading…' : v!.correctionCount > 0 ? `${v!.correctionCount} need your correction` : 'Awaiting HQ review'}
        </p>
      </StatCard>
    </section>
  )
}