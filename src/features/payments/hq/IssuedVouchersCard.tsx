// import { ListChecks } from 'lucide-react'
// import { useState } from 'react'

// import { allocationStatus, type ZoneAllocation } from '@/features/allocations/api'
// import { BLUE } from '@/features/auth/authStyles'
// import { cn } from '@/lib/utils'
// import { formatEspees } from '../voucher'
// import { CardHeading, cardClass } from './CardHeading'
// import { formatDate, type IssuedVoucher } from './hqPaymentsData'

// const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
// const COLLAPSED = 5

// const chip = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ring-1 ring-inset'
// function StatusChip({ voucher, allocation }: { voucher: IssuedVoucher; allocation: ZoneAllocation | undefined }) {
//   const tone =
//     voucher.status === 'revoked'
//       ? ['Revoked', 'bg-slate-100 text-slate-600 ring-slate-500/15']
//       : !allocation || allocationStatus(allocation) === 'exhausted'
//         ? ['Exhausted', 'bg-rose-50 text-rose-700 ring-rose-600/15']
//         : allocationStatus(allocation) === 'approaching'
//           ? ['Low', 'bg-amber-50 text-amber-700 ring-amber-600/15']
//           : ['Active', 'bg-emerald-50 text-emerald-700 ring-emerald-600/20']
//   return (
//     <span className={cn(chip, tone[1])}>
//       <span aria-hidden className="size-1.5 rounded-full bg-current" />
//       {tone[0]}
//     </span>
//   )
// }

// interface Props {
//   vouchers: IssuedVoucher[] | undefined
//   zones: Map<string, string> | undefined
//   allocations: ZoneAllocation[] | undefined
//   loading: boolean
//   failed: boolean
// }

// export function IssuedVouchersCard({ vouchers, zones, allocations, loading, failed }: Props) {
//   const [all, setAll] = useState(false)
//   const shown = all ? (vouchers ?? []) : (vouchers ?? []).slice(0, COLLAPSED)
//   const byZone = new Map((allocations ?? []).map((row) => [row.zone_id, row]))
//   const zoneName = (id: string) => zones?.get(id) ?? 'Zone'

//   return (
//     <section aria-labelledby="vouchers-heading" className={cn(cardClass, '@container p-4 sm:p-5')}>
//       <CardHeading id="vouchers-heading" icon={ListChecks} title="Issued Vouchers" subtitle="View all issued Espees allocations across zones.">
//         {vouchers && vouchers.length > COLLAPSED ? (
//           <button type="button" onClick={() => setAll((v) => !v)} className={cn('text-xs font-semibold hover:underline', focusRing)} style={{ color: BLUE }}>
//             {all ? 'Show fewer' : `View All (${vouchers.length}) →`}
//           </button>
//         ) : null}
//       </CardHeading>

//       {failed ? <p role="alert" className="mt-5 text-sm text-destructive">Issued Espees could not be loaded.</p> : null}
//       {loading ? <p role="status" className="mt-5 text-sm text-muted-foreground">Loading…</p> : null}
//       {vouchers && vouchers.length === 0 ? <p className="mt-5 rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">No Espees have been issued yet.</p> : null}

//       {shown.length > 0 ? (
//         <>
//           <ul className="mt-4 grid divide-y divide-border @xl:hidden" aria-label="Issued Espees">
//             {shown.map((voucher) => (
//               <li key={voucher.id} className="grid gap-2 py-4 first:pt-1">
//                 <div className="flex items-start justify-between gap-3">
//                   <p className="min-w-0 font-semibold break-words" style={{ color: BLUE }}>{zoneName(voucher.zone_id)}</p>
//                   <StatusChip voucher={voucher} allocation={byZone.get(voucher.zone_id)} />
//                 </div>
//                 <dl className="grid grid-cols-3 gap-2 text-sm">
//                   <div><dt className="text-[11px] text-muted-foreground">Issued</dt><dd className="font-semibold tabular-nums">{voucher.allocated_spaces.toLocaleString()}</dd></div>
//                   <div><dt className="text-[11px] text-muted-foreground">Zone balance</dt><dd className="font-semibold tabular-nums">{(byZone.get(voucher.zone_id)?.remaining_spaces ?? 0).toLocaleString()}</dd></div>
//                   <div><dt className="text-[11px] text-muted-foreground">Date</dt><dd className="font-medium">{formatDate(voucher.created_at)}</dd></div>
//                 </dl>
//                 {voucher.reference ? <p className="text-xs break-all text-muted-foreground">Ref: {voucher.reference}</p> : null}
//               </li>
//             ))}
//           </ul>

//           <div className="mt-4 hidden overflow-hidden rounded-xl border border-border @xl:block">
//             <table className="w-full table-fixed text-left text-[13px]">
//               <caption className="sr-only">Espees issued to zones</caption>
//               <colgroup><col className="w-[30%]" /><col className="w-[18%]" /><col className="w-[18%]" /><col className="w-[18%]" /><col className="w-[16%]" /></colgroup>
//               <thead>
//                 <tr className="border-b border-border bg-slate-50 text-xs font-semibold text-slate-700">
//                   <th scope="col" className="px-3 py-2.5">Zone</th>
//                   <th scope="col" className="px-3 py-2.5">Amount Issued</th>
//                   <th scope="col" className="px-3 py-2.5">Issued On</th>
//                   <th scope="col" className="px-3 py-2.5" title="What the zone has left across everything issued to it">Zone Balance</th>
//                   <th scope="col" className="px-3 py-2.5">Status</th>
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-border">
//                 {shown.map((voucher) => (
//                   <tr key={voucher.id}>
//                     <td className="px-3 py-2.5">
//                       <p className="truncate font-semibold" style={{ color: BLUE }} title={zoneName(voucher.zone_id)}>{zoneName(voucher.zone_id)}</p>
//                       {voucher.reference ? <p className="truncate text-xs text-muted-foreground" title={voucher.reference}>{voucher.reference}</p> : null}
//                     </td>
//                     <td className="px-3 py-2.5 font-semibold tabular-nums">{formatEspees(voucher.allocated_spaces)}</td>
//                     <td className="px-3 py-2.5 whitespace-nowrap">{formatDate(voucher.created_at)}</td>
//                     <td className="px-3 py-2.5 font-semibold tabular-nums">{(byZone.get(voucher.zone_id)?.remaining_spaces ?? 0).toLocaleString()}</td>
//                     <td className="px-3 py-2.5"><StatusChip voucher={voucher} allocation={byZone.get(voucher.zone_id)} /></td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         </>
//       ) : null}
//     </section>
//   )
// }


import { ListChecks } from 'lucide-react'
import { useState } from 'react'

import { allocationStatus, type ZoneAllocation } from '@/features/allocations/api'
import { BLUE } from '@/features/auth/authStyles'
import { cn } from '@/lib/utils'
import { CardHeading, cardClass } from './CardHeading'
import { EspeesAmount } from './EspeesAmount'
import { ZoneChip } from './ZoneChip'
import { formatDate, type IssuedVoucher } from './hqPaymentsData'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const COLLAPSED = 5

const chip = 'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap'
function StatusChip({ voucher, allocation }: { voucher: IssuedVoucher; allocation: ZoneAllocation | undefined }) {
  const tone =
    voucher.status === 'revoked'
      ? ['Revoked', 'border-slate-500/20 bg-slate-100 text-slate-600']
      : !allocation || allocationStatus(allocation) === 'exhausted'
        ? ['Exhausted', 'border-rose-600/20 bg-rose-50 text-rose-700']
        : allocationStatus(allocation) === 'approaching'
          ? ['Low', 'border-amber-600/20 bg-amber-50 text-amber-700']
          : ['Active', 'border-emerald-600/20 bg-emerald-50 text-emerald-700']
  return (
    <span className={cn(chip, tone[1])}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {tone[0]}
    </span>
  )
}

interface Props {
  vouchers: IssuedVoucher[] | undefined
  zones: Map<string, string> | undefined
  allocations: ZoneAllocation[] | undefined
  loading: boolean
  failed: boolean
}

export function IssuedVouchersCard({ vouchers, zones, allocations, loading, failed }: Props) {
  const [all, setAll] = useState(false)
  const shown = all ? (vouchers ?? []) : (vouchers ?? []).slice(0, COLLAPSED)
  const byZone = new Map((allocations ?? []).map((row) => [row.zone_id, row]))
  const zoneName = (id: string) => zones?.get(id) ?? 'Zone'

  return (
    <section aria-labelledby="vouchers-heading" className={cn(cardClass, '@container p-4 sm:p-5')}>
      <CardHeading id="vouchers-heading" icon={ListChecks} title="Issued Vouchers" subtitle="View all issued Espees allocations across zones.">
        {vouchers && vouchers.length > COLLAPSED ? (
          <button type="button" onClick={() => setAll((v) => !v)} className={cn('text-xs font-semibold hover:underline', focusRing)} style={{ color: BLUE }}>
            {all ? 'Show fewer' : `View All (${vouchers.length}) →`}
          </button>
        ) : null}
      </CardHeading>

      {failed ? <p role="alert" className="mt-5 text-sm text-destructive">Issued Espees could not be loaded.</p> : null}
      {loading ? <p role="status" className="mt-5 text-sm text-muted-foreground">Loading…</p> : null}
      {vouchers && vouchers.length === 0 ? <p className="mt-5 rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">No Espees have been issued yet.</p> : null}

      {shown.length > 0 ? (
        <>
          <ul className="mt-4 grid gap-3 lg:hidden" aria-label="Issued Espees">
            {shown.map((voucher) => (
              <li key={voucher.id} className="grid gap-3 rounded-xl border border-border p-3">
                <div className="flex items-start justify-between gap-3">
                  <ZoneChip id={voucher.zone_id} name={zoneName(voucher.zone_id)} className="flex-1" />
                  <StatusChip voucher={voucher} allocation={byZone.get(voucher.zone_id)} />
                </div>
                <dl className="grid grid-cols-3 gap-2 text-sm">
                  <div><dt className="text-[11px] text-muted-foreground">Issued</dt><dd className="font-semibold"><EspeesAmount value={voucher.allocated_spaces} /></dd></div>
                  <div><dt className="text-[11px] text-muted-foreground">Zone balance</dt><dd className="font-semibold"><EspeesAmount value={byZone.get(voucher.zone_id)?.remaining_spaces ?? 0} /></dd></div>
                  <div><dt className="text-[11px] text-muted-foreground">Date</dt><dd className="font-medium">{formatDate(voucher.created_at)}</dd></div>
                </dl>
                {voucher.reference ? <p className="text-xs break-all text-muted-foreground">Ref: {voucher.reference}</p> : null}
              </li>
            ))}
          </ul>

          <div className="mt-4 hidden overflow-x-auto rounded-xl border border-border lg:block">
            <table className="w-full table-fixed text-left text-[12px] 2xl:text-[13px]">
              <caption className="sr-only">Espees issued to zones</caption>
              <thead>
                <tr className="divide-x divide-border border-b border-border bg-muted/40 text-xs font-semibold text-slate-700">
                  <th scope="col" className="px-2.5 py-3 2xl:px-3 w-[31%]">Zone</th>
                  <th scope="col" className="px-2.5 py-3 2xl:px-3 w-[18%]">Amount Issued</th>
                  <th scope="col" className="px-2.5 py-3 2xl:px-3 w-[17%]">Issued On</th>
                  <th scope="col" className="px-2.5 py-3 2xl:px-3 w-[17%]" title="What the zone has left across everything issued to it">Zone Balance</th>
                  <th scope="col" className="px-2.5 py-3 2xl:px-3 w-[17%]">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {shown.map((voucher) => (
                  <tr key={voucher.id} className="divide-x divide-border transition-colors hover:bg-muted/30">
                    <td className="px-2.5 py-2.5 2xl:px-3"><ZoneChip wrap id={voucher.zone_id} name={zoneName(voucher.zone_id)} sub={voucher.reference ?? undefined} /></td>
                    <td className="px-2.5 py-2.5 2xl:px-3 font-semibold"><EspeesAmount value={voucher.allocated_spaces} /></td>
                    <td className="px-2.5 py-2.5 2xl:px-3 whitespace-nowrap">{formatDate(voucher.created_at)}</td>
                    <td className="px-2.5 py-2.5 2xl:px-3 font-semibold"><EspeesAmount value={byZone.get(voucher.zone_id)?.remaining_spaces ?? 0} /></td>
                    <td className="px-2.5 py-2.5 2xl:px-3"><StatusChip voucher={voucher} allocation={byZone.get(voucher.zone_id)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </section>
  )
}
