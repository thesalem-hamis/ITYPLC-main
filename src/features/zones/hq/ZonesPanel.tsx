// import { ArrowDown, ArrowUp, ChevronDown, ChevronsUpDown, Download, Search, SearchX } from 'lucide-react'
// import { useMemo, useState } from 'react'

// import { NAVY } from '@/features/auth/authStyles'
// import { cn } from '@/lib/utils'
// import { ZonePagination } from './ZonePagination'
// import { STATUS_LABEL, ZONE_PAGE_SIZES, filterZones, sortZones, type PaymentFilter, type ZoneFilterState, type ZoneSort, type ZoneSortKey, type ZoneStatus, type ZoneSummary } from './zoneData'

// const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
// const control = 'h-10 rounded-lg border border-border bg-white text-sm transition-colors hover:bg-muted/40'
// const STATUS_TONE: Record<ZoneStatus, string> = { active: 'text-emerald-600', pending: 'text-amber-600', inactive: 'text-rose-600' }

// export function StatusText({ status }: { status: ZoneStatus }) {
//   return (
//     <span className={cn('inline-flex items-center gap-2 text-[13px] font-medium whitespace-nowrap', STATUS_TONE[status])}>
//       <span aria-hidden className="size-1.5 rounded-full bg-current" />
//       {STATUS_LABEL[status]}
//     </span>
//   )
// }

// function Select({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: React.ReactNode }) {
//   return (
//     <div className="relative min-w-0">
//       <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} className={cn(control, 'w-full appearance-none truncate pr-9 pl-3.5 sm:w-44', focusRing)}>
//         {children}
//       </select>
//       <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted-foreground" />
//     </div>
//   )
// }

// function SortTh({ label, k, sort, onSort, className }: { label: string; k: ZoneSortKey; sort: ZoneSort; onSort: (key: ZoneSortKey) => void; className?: string }) {
//   const active = sort.key === k
//   const Icon = !active ? ChevronsUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown
//   return (
//     <th scope="col" aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={cn('px-3 py-2.5 text-xs font-semibold text-slate-700', className)}>
//       <button type="button" onClick={() => onSort(k)} className={cn('inline-flex items-center gap-1.5 font-semibold hover:text-foreground', focusRing)}>
//         {label}
//         <Icon aria-hidden className={cn('size-3.5', !active && 'opacity-50')} />
//       </button>
//     </th>
//   )
// }

// function Th({ children, className }: { children: React.ReactNode; className?: string }) {
//   return (
//     <th scope="col" className={cn('px-3 py-2.5 text-xs font-semibold text-slate-700', className)}>
//       {children}
//     </th>
//   )
// }

// const viewButton = cn('inline-flex h-8 items-center justify-center rounded-lg border border-border bg-white px-4 text-[13px] font-semibold text-primary transition-colors hover:bg-muted/40', focusRing)

// interface Props {
//   /** "analytics" shows performance numbers; "activation" shows activation details */
//   mode: 'analytics' | 'activation'
//   rows: ZoneSummary[] | undefined
//   loading: boolean
//   failed: boolean
//   onView: (zoneId: string) => void
//   onExport: (rows: ZoneSummary[]) => void
//   /** Set by "View All" on the top-zones card to jump to the biggest zones */
//   forcedSort?: ZoneSort
// }

// /** Filters, table and pagination for the zones list. */
// export function ZonesPanel({ mode, rows, loading, failed, onView, onExport, forcedSort }: Props) {
//   const analytics = mode === 'analytics'
//   const [filters, setFilters] = useState<ZoneFilterState>({ search: '', status: 'all', payment: 'all' })
//   const [ownSort, setSort] = useState<ZoneSort>({ key: 'code', dir: 'asc' })
//   const sort = forcedSort ?? ownSort
//   const [page, setPage] = useState(0)
//   const [pageSize, setPageSize] = useState<number>(10)

//   const filtered = useMemo(() => sortZones(filterZones(rows ?? [], filters, analytics), sort), [rows, filters, sort, analytics])
//   const pageCount = Math.max(Math.ceil(filtered.length / pageSize), 1)
//   const safePage = Math.min(page, pageCount - 1)
//   const start = safePage * pageSize
//   const visible = filtered.slice(start, start + pageSize)
//   const narrowed = filters.search.trim() !== '' || filters.status !== 'all' || (analytics && filters.payment !== 'all')

//   const patch = (next: Partial<ZoneFilterState>) => {
//     setFilters((current) => ({ ...current, ...next }))
//     setPage(0)
//   }
//   const changeSort = (key: ZoneSortKey) => {
//     setSort((current) => (current.key === key ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'code' || key === 'name' ? 'asc' : 'desc' }))
//     setPage(0)
//   }

//   return (
//     <section aria-label={analytics ? 'Zone analytics' : 'Zone activation'} className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white">
//       <div className="flex flex-wrap items-center gap-2.5 p-3.5 sm:p-4">
//         <div className="relative w-full sm:w-72">
//           <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
//           <input
//             type="search"
//             aria-label="Search zones"
//             placeholder="Search by Zone ID or Zone Name…"
//             value={filters.search}
//             onChange={(event) => patch({ search: event.target.value })}
//             className={cn(control, 'w-full pr-3 pl-10 placeholder:text-muted-foreground', focusRing)}
//           />
//         </div>
//         <Select label="Zone status" value={filters.status} onChange={(status) => patch({ status: status as ZoneFilterState['status'] })}>
//           <option value="all">All Statuses</option>
//           <option value="active">Active</option>
//           <option value="pending">Pending activation</option>
//           <option value="inactive">Inactive</option>
//         </Select>
//         {analytics ? (
//           <Select label="Payment status" value={filters.payment} onChange={(payment) => patch({ payment: payment as PaymentFilter })}>
//             <option value="all">All Payment Status</option>
//             <option value="unpaid">Has unpaid delegates</option>
//             <option value="paid">Fully paid</option>
//             <option value="empty">No registrations</option>
//           </Select>
//         ) : null}
//         <button type="button" disabled={filtered.length === 0} onClick={() => onExport(filtered)} className={cn(control, 'ml-auto inline-flex items-center gap-2 px-4 font-medium disabled:opacity-50 max-sm:w-full max-sm:justify-center', focusRing)}>
//           <Download aria-hidden className="size-4" />
//           Export Zones
//         </button>
//       </div>

//       {failed ? <p role="alert" className="border-t border-border p-5 text-sm text-destructive">Zones could not be loaded. Refresh and try again.</p> : null}
//       {loading ? <p role="status" className="border-t border-border p-5 text-sm text-muted-foreground">Loading zones…</p> : null}

//       {rows && filtered.length === 0 ? (
//         <div className="grid justify-items-center gap-3 border-t border-border px-6 py-12 text-center">
//           <SearchX aria-hidden className="size-6 text-muted-foreground" />
//           <p className="font-semibold" style={{ color: NAVY }}>{narrowed ? 'No zones match' : 'No zones yet'}</p>
//           {narrowed ? (
//             <button type="button" onClick={() => patch({ search: '', status: 'all', payment: 'all' })} className={cn(control, 'px-4 font-medium', focusRing)}>
//               Clear filters
//             </button>
//           ) : null}
//         </div>
//       ) : null}

//       {visible.length > 0 ? (
//         <>
//           {/* Phones and tablets */}
//           <ul className="grid divide-y divide-border border-t border-border lg:hidden" aria-label="Zones">
//             {visible.map((row) => (
//               <li key={row.zone.id} className="grid gap-3 p-4">
//                 <div className="flex items-start justify-between gap-3">
//                   <div className="min-w-0">
//                     <p className="font-semibold break-words" style={{ color: NAVY }}>{row.zone.name}</p>
//                     <p className="text-xs text-muted-foreground">{row.zone.zone_id_code ?? '—'}</p>
//                   </div>
//                   <StatusText status={row.status} />
//                 </div>
//                 {analytics ? (
//                   <dl className="grid grid-cols-4 gap-2 text-sm">
//                     {[['Registered', row.registered], ['Paid', row.paid], ['Unpaid', row.unpaid], ['Cell leaders', row.cellLeaders]].map(([label, value]) => (
//                       <div key={label}>
//                         <dt className="text-[11px] text-muted-foreground">{label}</dt>
//                         <dd className="font-semibold tabular-nums">{Number(value).toLocaleString()}</dd>
//                       </div>
//                     ))}
//                   </dl>
//                 ) : (
//                   <dl className="grid gap-1 text-sm">
//                     <div><dt className="inline text-muted-foreground">Activated: </dt><dd className="inline font-medium">{row.zone.activated_at ? new Date(row.zone.activated_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</dd></div>
//                     <div className="break-all"><dt className="inline text-muted-foreground">Admin email: </dt><dd className="inline font-medium">{row.zone.admin_email ?? '—'}</dd></div>
//                   </dl>
//                 )}
//                 <button type="button" onClick={() => onView(row.zone.id)} aria-haspopup="dialog" aria-controls="zone-management-dialog" className={cn(viewButton, 'w-full')}>
//                   {analytics ? 'View' : 'Manage'}
//                 </button>
//               </li>
//             ))}
//           </ul>

//           {/* Wide screens */}
//           <div className="hidden border-t border-border lg:block">
//             <table className="w-full table-fixed text-left text-[13px]">
//               <caption className="sr-only">{analytics ? 'Registration analytics for every zone' : 'All zones and their activation status'}</caption>
//               <colgroup>
//                 {analytics ? (
//                   <>
//                     <col className="w-[4%]" /><col className="w-[11%]" /><col className="w-[24%]" /><col className="w-[11%]" /><col className="w-[12%]" />
//                     <col className="w-[9%]" /><col className="w-[9%]" /><col className="w-[10%]" /><col className="w-[10%]" />
//                   </>
//                 ) : (
//                   <>
//                     <col className="w-[4%]" /><col className="w-[12%]" /><col className="w-[24%]" /><col className="w-[12%]" /><col className="w-[17%]" /><col className="w-[21%]" /><col className="w-[10%]" />
//                   </>
//                 )}
//               </colgroup>
//               <thead>
//                 <tr className="border-b border-border bg-slate-50">
//                   <Th>#</Th>
//                   <SortTh label="Zone ID" k="code" sort={sort} onSort={changeSort} />
//                   <SortTh label="Zone Name" k="name" sort={sort} onSort={changeSort} />
//                   <Th>Status</Th>
//                   {analytics ? (
//                     <>
//                       <SortTh label="Registered / Target" k="registered" sort={sort} onSort={changeSort} className="text-right" />
//                       <SortTh label="Paid" k="paid" sort={sort} onSort={changeSort} className="text-right" />
//                       <SortTh label="Unpaid" k="unpaid" sort={sort} onSort={changeSort} className="text-right" />
//                       <SortTh label="Cell Leaders" k="cellLeaders" sort={sort} onSort={changeSort} className="text-right" />
//                     </>
//                   ) : (
//                     <>
//                       <Th>Activated</Th>
//                       <Th>Admin email</Th>
//                     </>
//                   )}
//                   <Th className="text-center">Actions</Th>
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-border">
//                 {visible.map((row, index) => (
//                   <tr key={row.zone.id} className="transition-colors hover:bg-muted/30">
//                     <td className="px-3 py-2.5 text-muted-foreground tabular-nums">{start + index + 1}</td>
//                     <td className="truncate px-3 py-2.5 font-medium" title={row.zone.zone_id_code ?? undefined}>{row.zone.zone_id_code ?? '—'}</td>
//                     <td className="truncate px-3 py-2.5 font-medium" style={{ color: NAVY }} title={row.zone.name}>{row.zone.name}</td>
//                     <td className="px-3 py-2.5"><StatusText status={row.status} /></td>
//                     {analytics ? (
//                       <>
//                         <td className="px-3 py-2.5 text-right tabular-nums">{row.registered.toLocaleString()}</td>
//                         <td className="px-3 py-2.5 text-right tabular-nums">{row.paid.toLocaleString()}</td>
//                         <td className="px-3 py-2.5 text-right tabular-nums">{row.unpaid.toLocaleString()}</td>
//                         <td className="px-3 py-2.5 text-right tabular-nums">{row.cellLeaders.toLocaleString()}</td>
//                       </>
//                     ) : (
//                       <>
//                         <td className="px-3 py-2.5 whitespace-nowrap">{row.zone.activated_at ? new Date(row.zone.activated_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td>
//                         <td className="truncate px-3 py-2.5 text-muted-foreground" title={row.zone.admin_email ?? undefined}>{row.zone.admin_email ?? '—'}</td>
//                       </>
//                     )}
//                     <td className="px-3 py-2.5 text-center">
//                       <button type="button" onClick={() => onView(row.zone.id)} aria-haspopup="dialog" aria-controls="zone-management-dialog" aria-label={`${analytics ? 'View' : 'Manage'} ${row.zone.name}`} className={viewButton}>
//                         {analytics ? 'View' : 'Manage'}
//                       </button>
//                     </td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         </>
//       ) : null}

//       {filtered.length > 0 ? (
//         <ZonePagination
//           page={safePage}
//           pageSize={ZONE_PAGE_SIZES.includes(pageSize as (typeof ZONE_PAGE_SIZES)[number]) ? pageSize : 10}
//           total={filtered.length}
//           onPage={setPage}
//           onPageSize={(size) => {
//             setPageSize(size)
//             setPage(0)
//           }}
//         />
//       ) : null}
//     </section>
//   )
// }


import { ArrowDown, ArrowUp, ChevronDown, ChevronsUpDown, Download, Eye, Search, SearchX, Settings2 } from 'lucide-react'
import { useMemo, useState } from 'react'

import { NAVY } from '@/features/auth/authStyles'
import { cn } from '@/lib/utils'
import { ZonePagination } from './ZonePagination'
import { STATUS_LABEL, ZONE_PAGE_SIZES, filterZones, sortZones, type PaymentFilter, type ZoneFilterState, type ZoneSort, type ZoneSortKey, type ZoneStatus, type ZoneSummary } from './zoneData'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
/** Same pill controls as the Delegates page */
const control = 'h-10 rounded-full border border-border bg-white text-sm transition-colors hover:bg-muted/40'
const STATUS_TONE: Record<ZoneStatus, string> = {
  active: 'border-emerald-600/20 bg-emerald-50 text-emerald-700',
  pending: 'border-amber-600/20 bg-amber-50 text-amber-700',
  inactive: 'border-rose-600/20 bg-rose-50 text-rose-700',
}
const AVATAR = ['bg-sky-100 text-sky-700', 'bg-violet-100 text-violet-700', 'bg-emerald-100 text-emerald-700', 'bg-orange-100 text-orange-700']

export function StatusText({ status }: { status: ZoneStatus }) {
  return (
    <span className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap', STATUS_TONE[status])}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {STATUS_LABEL[status]}
    </span>
  )
}

function initialsOf(name: string) {
  const words = name.trim().split(/\s+/).filter((word) => word.toUpperCase() !== 'ZONE')
  const letters = words.length > 1 ? `${words[0][0]}${words[1][0]}` : (words[0] ?? name).slice(0, 2)
  return letters.toUpperCase() || '?'
}

/** Same zone, same colour */
function ZoneAvatar({ id, name }: { id: string; name: string }) {
  const index = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % AVATAR.length
  return (
    <span aria-hidden className={cn('grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold', AVATAR[index])}>
      {initialsOf(name)}
    </span>
  )
}

function ZoneIdentity({ row }: { row: ZoneSummary }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <ZoneAvatar id={row.zone.id} name={row.zone.name} />
      <span className="min-w-0">
        <span className="block truncate font-semibold" style={{ color: NAVY }} title={row.zone.name}>{row.zone.name}</span>
        <span className="block truncate text-xs text-muted-foreground">{row.zone.admin_email ?? 'Not activated yet'}</span>
      </span>
    </div>
  )
}

function Select({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: React.ReactNode }) {
  return (
    <div className="relative min-w-0 max-sm:flex-1 max-sm:basis-[calc(50%-0.3rem)]">
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)} className={cn(control, 'w-full appearance-none truncate pr-9 pl-4 sm:w-48', focusRing)}>
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  )
}

function SortTh({ label, k, sort, onSort, className }: { label: string; k: ZoneSortKey; sort: ZoneSort; onSort: (key: ZoneSortKey) => void; className?: string }) {
  const active = sort.key === k
  const Icon = !active ? ChevronsUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown
  return (
    <th scope="col" aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={cn('px-3 py-3 text-xs font-semibold whitespace-nowrap text-slate-700', className)}>
      <button type="button" onClick={() => onSort(k)} className={cn('inline-flex items-center gap-1.5 font-semibold hover:text-foreground', focusRing, active && 'text-primary')}>
        {label}
        <Icon aria-hidden className={cn('size-3.5', !active && 'opacity-50')} />
      </button>
    </th>
  )
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th scope="col" className={cn('px-3 py-3 text-xs font-semibold whitespace-nowrap text-slate-700', className)}>
      {children}
    </th>
  )
}

/** Solid blue pill with an icon, like the Delegates page actions */
const actionButton = cn('inline-flex h-8 items-center justify-center gap-1.5 rounded-full bg-primary px-4 text-[13px] font-semibold text-primary-foreground transition-colors hover:bg-primary/90', focusRing)

const fmtDate = (value: string | null) => (value ? new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '—')

function ActionButton({ analytics, name, onClick, className }: { analytics: boolean; name: string; onClick: () => void; className?: string }) {
  const Icon = analytics ? Eye : Settings2
  return (
    <button type="button" onClick={onClick} aria-haspopup="dialog" aria-controls="zone-management-dialog" aria-label={`${analytics ? 'View' : 'Manage'} ${name}`} className={cn(actionButton, className)}>
      <Icon aria-hidden className="size-3.5" />
      {analytics ? 'View' : 'Manage'}
    </button>
  )
}

interface Props {
  /** "analytics" shows performance numbers; "activation" shows activation details */
  mode: 'analytics' | 'activation'
  rows: ZoneSummary[] | undefined
  loading: boolean
  failed: boolean
  onView: (zoneId: string) => void
  onExport: (rows: ZoneSummary[]) => void
  /** Set by "View All" on the top-zones card to jump to the biggest zones */
  forcedSort?: ZoneSort
}

/** Filters, table and pagination for the zones list. */
export function ZonesPanel({ mode, rows, loading, failed, onView, onExport, forcedSort }: Props) {
  const analytics = mode === 'analytics'
  const [filters, setFilters] = useState<ZoneFilterState>({ search: '', status: 'all', payment: 'all' })
  const [ownSort, setSort] = useState<ZoneSort>({ key: 'code', dir: 'asc' })
  const sort = forcedSort ?? ownSort
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState<number>(10)

  const filtered = useMemo(() => sortZones(filterZones(rows ?? [], filters, analytics), sort), [rows, filters, sort, analytics])
  const pageCount = Math.max(Math.ceil(filtered.length / pageSize), 1)
  const safePage = Math.min(page, pageCount - 1)
  const start = safePage * pageSize
  const visible = filtered.slice(start, start + pageSize)
  const narrowed = filters.search.trim() !== '' || filters.status !== 'all' || (analytics && filters.payment !== 'all')

  const patch = (next: Partial<ZoneFilterState>) => {
    setFilters((current) => ({ ...current, ...next }))
    setPage(0)
  }
  const changeSort = (key: ZoneSortKey) => {
    setSort((current) => (current.key === key ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'code' || key === 'name' ? 'asc' : 'desc' }))
    setPage(0)
  }

  return (
    <section aria-label={analytics ? 'Zone analytics' : 'Zone activation'} className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white">
      <div className="flex flex-wrap items-center gap-2.5 p-3.5 sm:p-4">
        <div className="relative w-full sm:w-72">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            aria-label="Search zones"
            placeholder="Search by Zone ID or Zone Name…"
            value={filters.search}
            onChange={(event) => patch({ search: event.target.value })}
            className={cn(control, 'w-full pr-3 pl-10 placeholder:text-muted-foreground', focusRing)}
          />
        </div>
        <Select label="Zone status" value={filters.status} onChange={(status) => patch({ status: status as ZoneFilterState['status'] })}>
          <option value="all">All statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending activation</option>
          <option value="inactive">Inactive</option>
        </Select>
        {analytics ? (
          <Select label="Payment status" value={filters.payment} onChange={(payment) => patch({ payment: payment as PaymentFilter })}>
            <option value="all">All payment status</option>
            <option value="unpaid">Has unpaid delegates</option>
            <option value="paid">Fully paid</option>
            <option value="empty">No registrations</option>
          </Select>
        ) : null}
        <button type="button" disabled={filtered.length === 0} onClick={() => onExport(filtered)} className={cn(control, 'inline-flex items-center gap-2 px-4 font-semibold disabled:opacity-50 max-sm:w-full max-sm:justify-center sm:ml-auto', focusRing)}>
          <Download aria-hidden className="size-4 text-primary" />
          Export zones
        </button>
      </div>

      {failed ? <p role="alert" className="border-t border-border p-5 text-sm text-destructive">Zones could not be loaded. Refresh and try again.</p> : null}
      {loading ? <p role="status" className="border-t border-border p-5 text-sm text-muted-foreground">Loading zones…</p> : null}

      {rows && filtered.length === 0 ? (
        <div className="grid justify-items-center gap-3 border-t border-border px-6 py-12 text-center">
          <SearchX aria-hidden className="size-6 text-muted-foreground" />
          <p className="font-semibold" style={{ color: NAVY }}>{narrowed ? 'No zones match' : 'No zones yet'}</p>
          {narrowed ? (
            <button type="button" onClick={() => patch({ search: '', status: 'all', payment: 'all' })} className={cn(control, 'px-4 font-semibold', focusRing)}>
              Clear filters
            </button>
          ) : null}
        </div>
      ) : null}

      {visible.length > 0 ? (
        <div className="@container border-t border-border">
          {/* Narrow containers: one card per zone */}
          <ul className="grid grid-cols-1 gap-3 p-3 @xl:grid-cols-2 @3xl:hidden" aria-label="Zones">
            {visible.map((row) => (
              <li key={row.zone.id} className="grid content-start gap-3 rounded-xl border border-border p-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <ZoneIdentity row={row} />
                  </div>
                  <StatusText status={row.status} />
                </div>
                <p className="text-xs text-muted-foreground">Zone ID <span className="font-semibold text-foreground">{row.zone.zone_id_code ?? '—'}</span> — {row.zone.name}</p>
                {analytics ? (
                  <dl className="grid grid-cols-4 gap-1.5 text-center">
                    {([['Registered / Target', row.target > 0 ? `${row.registered.toLocaleString()} / ${row.target.toLocaleString()}` : row.registered.toLocaleString(), 'bg-blue-50 text-blue-700'], ['Paid', row.paid, 'bg-emerald-50 text-emerald-700'], ['Unpaid', row.unpaid, 'bg-rose-50 text-rose-700'], ['Leaders', row.cellLeaders, 'bg-slate-100 text-slate-700']] as const).map(([label, value, tone]) => (
                      <div key={label} className={cn('rounded-lg px-1 py-1.5', tone)}>
                        <dt className="truncate text-[10px] opacity-80">{label}</dt>
                        <dd className="text-sm font-bold tabular-nums">{value.toLocaleString()}</dd>
                      </div>
                    ))}
                  </dl>
                ) : (
                  <dl className="grid gap-1 text-sm">
                    <div><dt className="inline text-muted-foreground">Activated: </dt><dd className="inline font-medium">{fmtDate(row.zone.activated_at)}</dd></div>
                  </dl>
                )}
                <ActionButton analytics={analytics} name={row.zone.name} onClick={() => onView(row.zone.id)} className="h-9 w-full" />
              </li>
            ))}
          </ul>

          {/* Wide containers: table */}
          <div className="hidden overflow-x-auto @3xl:block">
            <table className="w-full min-w-[40rem] text-left text-[13px]">
              <caption className="sr-only">{analytics ? 'Registration analytics for every zone' : 'All zones and their activation status'}</caption>
              <thead>
                <tr className="border-b border-border bg-muted/40">
                  <SortTh label="Zone" k="name" sort={sort} onSort={changeSort} className="pl-4" />
                  <SortTh label="Zone ID" k="code" sort={sort} onSort={changeSort} />
                  <Th>Status</Th>
                  {analytics ? (
                    <>
                      <SortTh label="Registered / Target" k="registered" sort={sort} onSort={changeSort} className="text-right" />
                      <SortTh label="Paid" k="paid" sort={sort} onSort={changeSort} className="text-right" />
                      <SortTh label="Unpaid" k="unpaid" sort={sort} onSort={changeSort} className="text-right" />
                      <SortTh label="Cell Leaders" k="cellLeaders" sort={sort} onSort={changeSort} className="text-right" />
                    </>
                  ) : (
                    <Th>Activated</Th>
                  )}
                  <Th className="pr-4 text-right">Actions</Th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {visible.map((row) => (
                  <tr key={row.zone.id} className="align-middle transition-colors hover:bg-muted/30">
                    <td className="max-w-64 py-2.5 pr-3 pl-4"><ZoneIdentity row={row} /></td>
                    <td className="px-3 py-2.5 font-medium whitespace-nowrap">{row.zone.zone_id_code ?? '—'} — {row.zone.name}</td>
                    <td className="px-3 py-2.5"><StatusText status={row.status} /></td>
                    {analytics ? (
                      <>
                        <td className="px-3 py-2.5 text-right font-medium tabular-nums whitespace-nowrap">{row.registered.toLocaleString()}{row.target > 0 ? <span className="text-muted-foreground"> / {row.target.toLocaleString()}</span> : null}</td>
                        <td className="px-3 py-2.5 text-right font-medium text-emerald-600 tabular-nums">{row.paid.toLocaleString()}</td>
                        <td className={cn('px-3 py-2.5 text-right font-medium tabular-nums', row.unpaid > 0 ? 'text-rose-600' : 'text-muted-foreground')}>{row.unpaid.toLocaleString()}</td>
                        <td className="px-3 py-2.5 text-right tabular-nums">{row.cellLeaders.toLocaleString()}</td>
                      </>
                    ) : (
                      <td className="px-3 py-2.5 whitespace-nowrap">{fmtDate(row.zone.activated_at)}</td>
                    )}
                    <td className="py-2.5 pr-4 pl-3 text-right">
                      <ActionButton analytics={analytics} name={row.zone.name} onClick={() => onView(row.zone.id)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {filtered.length > 0 ? (
        <ZonePagination
          page={safePage}
          pageSize={ZONE_PAGE_SIZES.includes(pageSize as (typeof ZONE_PAGE_SIZES)[number]) ? pageSize : 10}
          total={filtered.length}
          onPage={setPage}
          onPageSize={(size) => {
            setPageSize(size)
            setPage(0)
          }}
        />
      ) : null}
    </section>
  )
}
