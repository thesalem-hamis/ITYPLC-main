import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight } from 'lucide-react'

import { cn } from '@/lib/utils'
import { STATUS_LABEL, formatDate, type ZoneOverviewRow, type ZoneStatus } from './zoneUtils'
import { ghostButton } from './zoneStyles'

export type SortKey = 'zoneIdCode' | 'registrations' | 'paid' | 'unpaid' | 'cellLeaders'
export interface SortState {
  key: SortKey
  dir: 'asc' | 'desc'
}

const statusDot: Record<ZoneStatus, string> = {
  active: 'bg-emerald-500',
  pending: 'bg-blue-500',
  inactive: 'bg-orange-500',
}
const statusText: Record<ZoneStatus, string> = {
  active: 'text-emerald-700 dark:text-emerald-300',
  pending: 'text-blue-700 dark:text-blue-300',
  inactive: 'text-orange-700 dark:text-orange-300',
}

export function StatusPill({ status }: { status: ZoneStatus }) {
  return (
    <span className={cn('inline-flex items-center gap-2 text-xs font-semibold', statusText[status])}>
      <span aria-hidden className={cn('size-2 rounded-full', statusDot[status])} />
      {STATUS_LABEL[status]}
    </span>
  )
}

function SortHeader({ label, sortKey, sort, onSort, align = 'left' }: { label: string; sortKey: SortKey; sort: SortState; onSort: (key: SortKey) => void; align?: 'left' | 'right' }) {
  const active = sort.key === sortKey
  const Icon = !active ? ArrowUpDown : sort.dir === 'asc' ? ArrowUp : ArrowDown
  return (
    <th scope="col" aria-sort={active ? (sort.dir === 'asc' ? 'ascending' : 'descending') : 'none'} className={cn('px-4 py-3 font-semibold', align === 'right' && 'text-right')}>
      <button
        type="button"
        onClick={() => onSort(sortKey)}
        className={cn('inline-flex items-center gap-1.5 rounded-md hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring', active && 'text-primary')}
      >
        {label}
        <Icon size={13} aria-hidden className={active ? '' : 'opacity-50'} />
      </button>
    </th>
  )
}

interface ZonesTableProps {
  rows: ZoneOverviewRow[]
  /** 1-based number of the first row on this page */
  startIndex: number
  sort: SortState
  onSort: (key: SortKey) => void
  selectedId: string | null
  onView: (id: string) => void
  emptyText: string
}

/** Analytics table: registrations, paid, unpaid and cell leaders for each zone. */
export function ZonesTable({ rows, startIndex, sort, onSort, selectedId, onView, emptyText }: ZonesTableProps) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[56rem] text-left text-sm">
        <caption className="sr-only">Registration analytics for every zone</caption>
        <thead className="bg-muted/50 text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="w-12 px-4 py-3 font-semibold">#</th>
            <SortHeader label="Zone ID" sortKey="zoneIdCode" sort={sort} onSort={onSort} />
            <th scope="col" className="px-4 py-3 font-semibold">Zone name</th>
            <th scope="col" className="px-4 py-3 font-semibold">Status</th>
            <SortHeader label="Registrations" sortKey="registrations" sort={sort} onSort={onSort} align="right" />
            <SortHeader label="Paid" sortKey="paid" sort={sort} onSort={onSort} align="right" />
            <SortHeader label="Unpaid" sortKey="unpaid" sort={sort} onSort={onSort} align="right" />
            <SortHeader label="Cell leaders" sortKey="cellLeaders" sort={sort} onSort={onSort} align="right" />
            <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((zone, index) => (
            <tr key={zone.id} className={cn('transition-colors hover:bg-muted/40', zone.id === selectedId && 'bg-primary/5')}>
              <td className="px-4 py-3 text-muted-foreground tabular-nums">{startIndex + index}</td>
              <td className="px-4 py-3 font-semibold">{zone.zoneIdCode}</td>
              <td className="px-4 py-3 font-medium uppercase">{zone.name}</td>
              <td className="px-4 py-3"><StatusPill status={zone.status} /></td>
              <td className="px-4 py-3 text-right tabular-nums">{zone.registrations.toLocaleString()}</td>
              <td className="px-4 py-3 text-right tabular-nums">{zone.paid.toLocaleString()}</td>
              <td className={cn('px-4 py-3 text-right tabular-nums', zone.unpaid > 0 && 'font-semibold text-pink-700 dark:text-pink-300')}>{zone.unpaid.toLocaleString()}</td>
              <td className="px-4 py-3 text-right tabular-nums">{zone.cellLeaders.toLocaleString()}</td>
              <td className="px-4 py-3 text-right">
                <button
                  type="button"
                  className={cn(ghostButton, 'h-8 px-4 text-xs')}
                  aria-haspopup="dialog"
                  aria-controls="zone-management-dialog"
                  aria-label={`View ${zone.name}`}
                  onClick={() => onView(zone.id)}
                >
                  View
                </button>
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">{emptyText}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

/** Activation & staff tab: which zones are activated and who signed them up. */
export function ActivationTable({ rows, selectedId, onManage, emptyText }: { rows: ZoneOverviewRow[]; selectedId: string | null; onManage: (id: string) => void; emptyText: string }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[44rem] text-left text-sm">
        <caption className="sr-only">All zones and their activation status</caption>
        <thead className="bg-muted/50 text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3 font-semibold">Zone ID</th>
            <th scope="col" className="px-4 py-3 font-semibold">Zone name</th>
            <th scope="col" className="px-4 py-3 font-semibold">Status</th>
            <th scope="col" className="px-4 py-3 font-semibold">Activated</th>
            <th scope="col" className="px-4 py-3 font-semibold">Admin email</th>
            <th scope="col" className="px-4 py-3 text-right font-semibold">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((zone) => (
            <tr key={zone.id} className={cn('transition-colors hover:bg-muted/40', zone.id === selectedId && 'bg-primary/5')}>
              <td className="px-4 py-3 font-semibold">{zone.zoneIdCode}</td>
              <td className="px-4 py-3 font-medium uppercase">{zone.name}</td>
              <td className="px-4 py-3"><StatusPill status={zone.status} /></td>
              <td className="px-4 py-3 text-muted-foreground">{formatDate(zone.activatedAt)}</td>
              <td className="max-w-56 truncate px-4 py-3 text-muted-foreground">{zone.adminEmail ?? '—'}</td>
              <td className="px-4 py-3 text-right">
                <button type="button" className={cn(ghostButton, 'h-8 px-4 text-xs')} aria-haspopup="dialog" aria-controls="zone-management-dialog" aria-label={`Manage ${zone.name}`} onClick={() => onManage(zone.id)}>
                  Manage
                </button>
              </td>
            </tr>
          ))}
          {rows.length === 0 && (
            <tr>
              <td colSpan={6} className="px-4 py-10 text-center text-muted-foreground">{emptyText}</td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

function pageList(current: number, last: number): (number | 'gap')[] {
  if (last <= 7) return Array.from({ length: last }, (_, i) => i + 1)
  const pages = new Set([1, last, current - 1, current, current + 1])
  const sorted = [...pages].filter((p) => p >= 1 && p <= last).sort((a, b) => a - b)
  const out: (number | 'gap')[] = []
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push('gap')
    out.push(p)
  })
  return out
}

interface PaginationProps {
  page: number
  pageSize: number
  total: number
  onPage: (page: number) => void
  onPageSize: (size: number) => void
}

export function Pagination({ page, pageSize, total, onPage, onPageSize }: PaginationProps) {
  const last = Math.max(Math.ceil(total / pageSize), 1)
  const from = total === 0 ? 0 : (page - 1) * pageSize + 1
  const to = Math.min(page * pageSize, total)
  const btn = 'grid size-8 place-items-center rounded-lg border border-border text-xs font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-40'

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-xs text-muted-foreground sm:px-5">
      <p>
        Showing {from.toLocaleString()}–{to.toLocaleString()} of {total.toLocaleString()} zones
      </p>
      <nav aria-label="Zones pagination" className="flex items-center gap-1.5">
        <button type="button" className={btn} aria-label="Previous page" disabled={page <= 1} onClick={() => onPage(page - 1)}>
          <ChevronLeft size={15} aria-hidden />
        </button>
        {pageList(page, last).map((p, i) =>
          p === 'gap' ? (
            <span key={`gap-${i}`} aria-hidden className="px-1">…</span>
          ) : (
            <button key={p} type="button" aria-current={p === page ? 'page' : undefined} className={cn(btn, p === page && 'border-primary bg-primary text-primary-foreground hover:bg-primary')} onClick={() => onPage(p)}>
              {p}
            </button>
          ),
        )}
        <button type="button" className={btn} aria-label="Next page" disabled={page >= last} onClick={() => onPage(page + 1)}>
          <ChevronRight size={15} aria-hidden />
        </button>
      </nav>
      <label className="flex items-center gap-2">
        Page size
        <select value={pageSize} onChange={(e) => onPageSize(Number(e.target.value))} className="h-8 rounded-lg border border-border bg-card px-2 text-xs font-semibold text-foreground">
          {[10, 25, 50, 100].map((n) => (
            <option key={n} value={n}>{n}</option>
          ))}
        </select>
      </label>
    </div>
  )
}
