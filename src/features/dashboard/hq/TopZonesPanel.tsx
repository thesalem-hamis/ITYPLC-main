// import { Trophy } from 'lucide-react'
// import { Link } from 'react-router-dom'

// import { paths } from '@/app/router/paths'
// import { BLUE, NAVY } from '@/features/auth/authStyles'
// import type { ZoneAnalytics } from '@/features/zones/api'
// import { paymentRate } from './hqMetrics'
// import { PanelHeading, panelClass, panelLinkClass } from './PanelHeading'

// const rateTone = (rate: number) => (rate >= 80 ? 'text-emerald-600' : rate >= 50 ? 'text-amber-600' : 'text-rose-600')

// interface Props {
//   zones: ZoneAnalytics[] | undefined
//   loading: boolean
//   failed: boolean
// }

// /** Five columns sized to fit the card: nothing scrolls sideways. */
// export function TopZonesPanel({ zones, loading, failed }: Props) {
//   const top = [...(zones ?? [])].sort((a, b) => b.total_registered - a.total_registered).slice(0, 5)

//   return (
//     <section aria-labelledby="top-zones-heading" className={panelClass}>
//       <PanelHeading id="top-zones-heading" icon={Trophy} title="Top Performing Zones">
//         <Link to={paths.admin.zones} className={panelLinkClass} style={{ color: BLUE }}>View all →</Link>
//       </PanelHeading>

//       {failed ? <p role="alert" className="mt-5 text-sm text-destructive">Zone performance could not be loaded.</p> : null}
//       {loading ? <p className="mt-5 text-sm text-muted-foreground">Loading zones…</p> : null}
//       {zones && top.length === 0 ? <p className="mt-5 text-sm text-muted-foreground">No zones yet.</p> : null}

//       {top.length > 0 ? (
//         <table className="mt-4 w-full table-fixed text-left text-sm">
//           <caption className="sr-only">The five zones with the most registered delegates</caption>
//           <thead className="text-xs text-muted-foreground">
//             <tr className="border-b border-border">
//               <th scope="col" className="w-7 pb-2.5 font-medium">#</th>
//               <th scope="col" className="pb-2.5 font-medium">Zone</th>
//               <th scope="col" className="w-[5.25rem] pb-2.5 text-right font-medium">Registered</th>
//               <th scope="col" className="w-12 pb-2.5 text-right font-medium">Paid</th>
//               <th scope="col" className="w-12 pb-2.5 text-right font-medium">Rate</th>
//             </tr>
//           </thead>
//           <tbody className="divide-y divide-border">
//             {top.map((zone, index) => {
//               const rate = paymentRate(zone.paid, zone.total_registered)
//               return (
//                 <tr key={zone.zone_id}>
//                   <td className="py-3.5 text-muted-foreground tabular-nums">{index + 1}</td>
//                   <td className="truncate py-3.5 pr-2 font-medium" style={{ color: NAVY }} title={zone.zone_name}>{zone.zone_name}</td>
//                   <td className="py-3.5 text-right tabular-nums">{zone.total_registered.toLocaleString()}</td>
//                   <td className="py-3.5 text-right tabular-nums">{zone.paid.toLocaleString()}</td>
//                   <td className={`py-3.5 text-right font-semibold tabular-nums ${rateTone(rate)}`}>{rate}%</td>
//                 </tr>
//               )
//             })}
//           </tbody>
//         </table>
//       ) : null}
//     </section>
//   )
// }


import { NAVY } from '@/features/auth/authStyles'
import type { ZoneAnalytics } from '@/features/zones/api'
import { cn } from '@/lib/utils'
import { AwardBurst } from './AwardBurst'
import { paymentRate } from './hqMetrics'
import { panelClass } from './PanelHeading'

const rateTone = (rate: number) => (rate >= 80 ? 'text-emerald-600' : rate >= 50 ? 'text-amber-600' : 'text-rose-600')

/** Header cells share one tinted band; the first and last round its ends. */
const head = 'bg-muted/50 px-2 py-2.5 text-sm font-medium text-muted-foreground first:rounded-l-lg last:rounded-r-lg'
const cell = 'px-2 py-3.5'
/** Every column except Zone shrinks to its content, so the zone name gets all the leftover width. */
const snug = 'w-px whitespace-nowrap'

interface Props {
  zones: ZoneAnalytics[] | undefined
  loading: boolean
  failed: boolean
}

export function TopZonesPanel({ zones, loading, failed }: Props) {
  const top = [...(zones ?? [])].sort((a, b) => b.total_registered - a.total_registered).slice(0, 25)

  return (
    // panelClass only, so the border and shadow match the Registration Trends card exactly.
    <section aria-labelledby="top-zones-heading" className={panelClass}>
      <div className="max-h-80 overflow-y-auto">
      <h2 id="top-zones-heading" className="flex items-center gap-1.5 font-display text-base font-semibold" style={{ color: NAVY }}>
        <AwardBurst />
        Top Performing Zones
      </h2>

      {failed ? <p role="alert" className="mt-5 text-sm text-destructive">Zone performance could not be loaded.</p> : null}
      {loading ? <p className="mt-5 text-sm text-muted-foreground">Loading zones…</p> : null}
      {zones && top.length === 0 ? <p className="mt-5 text-sm text-muted-foreground">No zones yet.</p> : null}

      {top.length > 0 ? (
        <table className="mt-4 w-full text-left text-sm">
          <caption className="sr-only">The top 25 zones with the most registered delegates</caption>
          <thead>
            <tr>
              <th scope="col" className={cn(head, snug)}>#</th>
              <th scope="col" className={head}>Zone</th>
              <th scope="col" className={cn(head, snug, 'text-right')}>Registered</th>
              <th scope="col" className={cn(head, snug, 'text-right')}>Paid</th>
              <th scope="col" className={cn(head, snug, 'text-right')}>Rate</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {top.map((zone, index) => {
              const rate = paymentRate(zone.paid, zone.total_registered)
              return (
                <tr key={zone.zone_id}>
                  <td className={cn(cell, snug, 'text-muted-foreground tabular-nums')}>{index + 1}</td>
                  <td className={cn(cell, 'text-[15px] leading-snug font-semibold break-words')} style={{ color: NAVY }}>{zone.zone_name}</td>
                  <td className={cn(cell, snug, 'text-right tabular-nums')}>{zone.total_registered.toLocaleString()}</td>
                  <td className={cn(cell, snug, 'text-right tabular-nums')}>{zone.paid.toLocaleString()}</td>
                  <td className={cn(cell, snug, 'text-right font-semibold tabular-nums', rateTone(rate))}>{rate}%</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      ) : null}
      </div>
    </section>
  )
}