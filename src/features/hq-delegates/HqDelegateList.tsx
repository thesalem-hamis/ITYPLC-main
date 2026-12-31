import { Checkbox } from '@/components/ui/checkbox'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { DelegateAvatar } from '@/features/delegates/DelegateAvatar'
import { formatDate, formatTime, kingsPassStatus, paymentStatus } from '@/features/delegates/format'
import { StatusBadge } from '@/features/delegates/StatusBadge'
import type { ParticipantRow } from '@/features/participants/api'
import { cn } from '@/lib/utils'
import { HqRowActions } from './HqRowAction'

interface ListProps {
  rows: ParticipantRow[]
  total: number
  view: 'list' | 'grid'
  selected: ReadonlyMap<string, ParticipantRow>
  activeId: string | null
  onToggle: (rows: ParticipantRow[], checked: boolean) => void
  onSelectAll: () => void
  onClearAll: () => void
  onOpen: (row: ParticipantRow) => void
  onReverse: (row: ParticipantRow) => void
  onEditDesignation?: (row: ParticipantRow) => void
}

const fullName = (row: ParticipantRow) => `${row.first_name} ${row.surname}`

function Identity({ row, onOpen }: { row: ParticipantRow; onOpen: () => void }) {
  return (
    <button type="button" onClick={onOpen} className="flex min-w-0 items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-ring">
      <DelegateAvatar id={row.id} first={row.first_name} last={row.surname} />
      <span className="min-w-0">
        <span className="block truncate font-semibold">{fullName(row)}</span>
        <span className="block truncate text-xs text-muted-foreground">{row.email ?? row.phone ?? 'No contact saved'}</span>
      </span>
    </button>
  )
}

/** Table on wide containers, cards on narrow ones or when grid view is chosen. Adds the zone for HQ. */
export function HqDelegateList({ rows, total, view, selected, activeId, onToggle, onSelectAll, onClearAll, onOpen, onReverse, onEditDesignation }: ListProps) {
  const count = rows.filter((row) => selected.has(row.id)).length
  const all = count === rows.length
  const allPagesSelected = selected.size === total && total > 0
  const pageFullySelected = all && rows.length > 0 && total > rows.length

  return (
    <div className="@container">
      <ul className={cn('grid grid-cols-1 gap-3 p-3 @xl:grid-cols-2 @5xl:grid-cols-3', view === 'list' && '@4xl:hidden')}>
        {rows.map((row) => (
          <li key={row.id} className={cn('grid content-start gap-3 rounded-xl border border-border p-3', activeId === row.id && 'border-primary')}>
            <div className="flex items-start gap-2">
              <Checkbox checked={selected.has(row.id)} onCheckedChange={(checked) => onToggle([row], checked)} aria-label={`Select ${fullName(row)}`} className="mt-2.5" />
              <div className="min-w-0 flex-1">
                <Identity row={row} onOpen={() => onOpen(row)} />
              </div>
              <HqRowActions row={row} onView={() => onOpen(row)} onReverse={() => onReverse(row)} onEditDesignation={onEditDesignation ? () => onEditDesignation(row) : undefined} />
            </div>
            <p className="text-sm">
              {row.designation ?? '—'}
              <span className="block text-xs text-muted-foreground">{row.zone_name}</span>
            </p>
            <div className="flex flex-wrap gap-2">
              <StatusBadge {...paymentStatus(row.payment_status)} />
              <StatusBadge {...kingsPassStatus(row.kingspass_status, row.payment_status)} />
            </div>
            <p className="text-xs text-muted-foreground">Registered {formatDate(row.created_at)}</p>
          </li>
        ))}
      </ul>

      {view === 'list' ? (
        <div className="hidden @4xl:block">
          {(pageFullySelected || allPagesSelected) ? (
            <div className="flex items-center justify-center gap-2 border-b border-border bg-blue-50 px-4 py-2 text-sm text-blue-700">
              {allPagesSelected ? (
                <>
                  <span>All {total} delegates are selected.</span>
                  <button type="button" className="font-semibold underline" onClick={onClearAll}>Clear selection</button>
                </>
              ) : (
                <>
                  <span>All {rows.length} delegates on this page are selected.</span>
                  <button type="button" className="font-semibold underline" onClick={onSelectAll}>Select all {total} delegates</button>
                </>
              )}
            </div>
          ) : null}
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="w-10 pl-4">
                  <Checkbox checked={allPagesSelected || all} indeterminate={!all && count > 0} onCheckedChange={(checked) => { if (!checked) onClearAll(); else onToggle(rows, true) }} aria-label="Select everyone on this page" />
                </TableHead>
                <TableHead>Delegate</TableHead>
                <TableHead>Designation</TableHead>
                <TableHead>Zone</TableHead>
                <TableHead>Payment</TableHead>
                <TableHead>KingsPass</TableHead>
                <TableHead>Registered</TableHead>
                <TableHead className="w-12 pr-3 text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row) => (
                <TableRow key={row.id} data-state={selected.has(row.id) || activeId === row.id ? 'selected' : undefined}>
                  <TableCell className="pl-4">
                    <Checkbox checked={selected.has(row.id)} onCheckedChange={(checked) => onToggle([row], checked)} aria-label={`Select ${fullName(row)}`} />
                  </TableCell>
                  <TableCell className="max-w-56">
                    <Identity row={row} onOpen={() => onOpen(row)} />
                  </TableCell>
                  <TableCell className="max-w-40 whitespace-normal">{row.designation ?? '—'}</TableCell>
                  <TableCell className="max-w-40 whitespace-normal">{row.zone_name}</TableCell>
                  <TableCell>
                    <StatusBadge {...paymentStatus(row.payment_status)} />
                  </TableCell>
                  <TableCell>
                    <StatusBadge {...kingsPassStatus(row.kingspass_status, row.payment_status)} />
                  </TableCell>
                  <TableCell>
                    <span className="block">{formatDate(row.created_at)}</span>
                    <span className="block text-xs text-muted-foreground">{formatTime(row.created_at)}</span>
                  </TableCell>
                  <TableCell className="pr-3 text-right">
                    <HqRowActions row={row} onView={() => onOpen(row)} onReverse={() => onReverse(row)} onEditDesignation={onEditDesignation ? () => onEditDesignation(row) : undefined} />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </div>
  )
}
