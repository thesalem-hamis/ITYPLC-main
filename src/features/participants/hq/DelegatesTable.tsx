import { ArrowDown, ArrowUp, ChevronsUpDown, Copy, Eye, MoreHorizontal, RefreshCw, SearchX, Undo2, Users, X } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'
import type { ParticipantRow } from '../api'
import { ActionMenu, type MenuAction } from './ActionMenu'
import { Avatar, KingspassBadge, PaymentBadge, QrBadge, RegistrationBadge, ToolsPassBadge } from './DelegateBadges'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
type Sort = 'newest' | 'oldest' | 'name'

// "Nov 12, 2026", as in the design
const dateFormat = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
const fullName = (row: ParticipantRow) => `${row.first_name} ${row.surname}`.trim()

/** Shared cell padding: tight enough that all ten columns fit at xl without scrolling */
const cell = 'px-2.5 py-3'

interface Props {
  rows: ParticipantRow[]
  loading: boolean
  fetching: boolean
  failed: boolean
  onRetry: () => void
  /** True when filters or a search are narrowing the list */
  filtered: boolean
  onClearFilters: () => void
  pendingIds: ReadonlySet<string>
  selected: ReadonlyMap<string, ParticipantRow>
  onToggleRow: (row: ParticipantRow) => void
  details: boolean
  sort: Sort
  onSort: (sort: Sort) => void
  onView: (row: ParticipantRow) => void
  onCopyEmail: (row: ParticipantRow) => void
  onReverse: (row: ParticipantRow) => void
}

function rowActions(props: Props, row: ParticipantRow): MenuAction[] {
  return [
    { label: 'View details', icon: Eye, onSelect: () => props.onView(row) },
    { label: 'Copy email', icon: Copy, onSelect: () => props.onCopyEmail(row), disabled: !row.email },
    ...(row.payment_status === 'paid' ? [{ label: 'Reverse payment', icon: Undo2, onSelect: () => props.onReverse(row), destructive: true }] : []),
  ]
}

function Bone({ className }: { className?: string }) {
  return <span aria-hidden className={cn('block h-3.5 animate-pulse rounded-full bg-muted motion-reduce:animate-none', className)} />
}

function Skeleton() {
  return (
    <div role="status" aria-label="Loading delegates" className="divide-y divide-border">
      {Array.from({ length: 8 }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-5 py-4">
          <Bone className="size-4 rounded" />
          <span aria-hidden className="size-9 shrink-0 animate-pulse rounded-full bg-muted motion-reduce:animate-none" />
          <Bone className="w-40" />
          <Bone className="hidden w-48 xl:block" />
          <Bone className="ml-auto w-24" />
        </div>
      ))}
    </div>
  )
}

function SortHeader({ label, state, onClick }: { label: string; state: 'none' | 'asc' | 'desc'; onClick: () => void }) {
  const Icon = state === 'asc' ? ArrowUp : state === 'desc' ? ArrowDown : ChevronsUpDown
  return (
    <button type="button" onClick={onClick} className={cn('inline-flex items-center gap-1 text-left font-semibold leading-tight hover:text-foreground', focusRing)}>
      {label}
      <Icon aria-hidden className={cn('size-3.5 shrink-0', state === 'none' && 'opacity-50')} />
    </button>
  )
}

function Th({ children, sort, className }: { children: ReactNode; sort?: 'ascending' | 'descending' | 'none'; className?: string }) {
  return (
    <th scope="col" aria-sort={sort} className={cn('px-2.5 py-3 align-middle text-xs leading-tight font-semibold text-foreground/80', className)}>
      {children}
    </th>
  )
}

export function DelegatesTable(props: Props) {
  const { rows, loading, fetching, failed, onRetry, filtered, onClearFilters, pendingIds, selected, onToggleRow, details, sort, onSort } = props

  if (failed)
    return (
      <p role="alert" className="flex flex-wrap items-center gap-3 p-5 text-destructive">
        The delegates could not be loaded.
        <button type="button" onClick={onRetry} className={cn('inline-flex items-center gap-1.5 font-semibold underline underline-offset-4', focusRing)}>
          <RefreshCw aria-hidden className="size-3.5" />
          Try again
        </button>
      </p>
    )
  if (loading) return <Skeleton />

  if (rows.length === 0)
    return (
      <div className="grid justify-items-center gap-4 px-6 py-14 text-center">
        <span className="grid size-12 place-items-center rounded-full bg-primary/10 text-primary">{filtered ? <SearchX aria-hidden className="size-5" /> : <Users aria-hidden className="size-5" />}</span>
        <div>
          <p className="font-semibold">{filtered ? 'No delegates found' : 'No delegates yet'}</p>
          <p className="mt-1 max-w-sm text-sm text-muted-foreground">
            {filtered ? 'Nothing matches your search or filters. Try a different name, or reset the filters to see everyone.' : 'Delegates who register in any zone will show up here.'}
          </p>
        </div>
        {filtered ? (
          <button type="button" onClick={onClearFilters} className={cn('inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-semibold hover:bg-muted/40', focusRing)}>
            <X aria-hidden className="size-4" />
            Reset filters
          </button>
        ) : null}
      </div>
    )

  const wide = details
  return (
    <div aria-busy={fetching} className={cn('transition-opacity duration-200', fetching && 'opacity-60')}>
      {/* Phones and tablets: one card per delegate */}
      <ul className="grid divide-y divide-border xl:hidden" aria-label="Delegates">
        {rows.map((row) => (
          <li key={row.id} className="grid gap-3 p-4">
            <div className="flex items-start gap-3">
              <input type="checkbox" aria-label={`Select ${fullName(row)}`} checked={selected.has(row.id)} onChange={() => onToggleRow(row)} className="mt-2.5 size-4 shrink-0 accent-primary" />
              <Avatar id={row.id} first={row.first_name} last={row.surname} />
              <div className="min-w-0 flex-1">
                <p className="font-semibold break-words">{fullName(row)}</p>
                <p className="text-xs break-all text-muted-foreground">{row.email ?? 'No email'}</p>
              </div>
              <ActionMenu label={`Actions for ${fullName(row)}`} trigger={<MoreHorizontal aria-hidden className="size-4" />} triggerClassName={cn('grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted', focusRing)} actions={rowActions(props, row)} />
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 pl-7 text-sm">
              <div className="min-w-0"><dt className="text-xs text-muted-foreground">Zone</dt><dd className="font-medium break-words">{row.zone_name}</dd></div>
              <div className="min-w-0"><dt className="text-xs text-muted-foreground">Designation</dt><dd className="font-medium break-words">{row.designation ?? '—'}</dd></div>
              <div className="min-w-0"><dt className="text-xs text-muted-foreground">Age range</dt><dd className="font-medium">{row.age_group ?? '—'}</dd></div>
              <div className="min-w-0"><dt className="text-xs text-muted-foreground">Registration date</dt><dd className="font-medium">{dateFormat.format(new Date(row.created_at))}</dd></div>
              <div className="min-w-0"><dt className="text-xs text-muted-foreground">Payment</dt><dd><PaymentBadge status={row.payment_status} pending={pendingIds.has(row.id)} /></dd></div>
              <div className="min-w-0"><dt className="text-xs text-muted-foreground">KingsPass</dt><dd><KingspassBadge status={row.kingspass_status} /></dd></div>
              {details ? (
                <>
                  <div className="min-w-0"><dt className="text-xs text-muted-foreground">Phone</dt><dd className="font-medium break-all">{row.phone ?? '—'}</dd></div>
                  <div className="min-w-0"><dt className="text-xs text-muted-foreground">Country</dt><dd className="font-medium">{row.country ?? '—'}</dd></div>
                  <div className="min-w-0"><dt className="text-xs text-muted-foreground">KingsChat</dt><dd className="font-medium break-all">{row.kingschat_username ?? '—'}</dd></div>
                  <div className="min-w-0"><dt className="text-xs text-muted-foreground">Registration</dt><dd><RegistrationBadge status={row.registration_status} /></dd></div>
                  <div className="min-w-0"><dt className="text-xs text-muted-foreground">QR code</dt><dd><QrBadge status={row.qr_status} /></dd></div>
                  <div className="min-w-0"><dt className="text-xs text-muted-foreground">Kings Pass</dt><dd><ToolsPassBadge status={row.tools_pass_status} /></dd></div>
                </>
              ) : null}
            </dl>
          </li>
        ))}
      </ul>

      {/* Wide screens: fixed layout so the ten columns always fit; scrolls only when "View details" adds columns */}
      <div className={cn('hidden xl:block', wide && 'overflow-x-auto')}>
        <table className={cn('w-full text-left text-sm', wide ? 'min-w-[88rem]' : 'table-fixed')}>
          <caption className="sr-only">Delegates across all zones</caption>
          {wide ? null : (
            <colgroup>
              {/* select, name, email, zone, designation, age, payment, kingspass, actions = 100% */}
              <col className="w-[3.5%]" />
              <col className="w-[16%]" />
              <col className="w-[14%]" />
              <col className="w-[12%]" />
              <col className="w-[11.5%]" />
              <col className="w-[8.5%]" />
              <col className="w-[11.5%]" />
              <col className="w-[16%]" />
              <col className="w-[7%]" />
            </colgroup>
          )}
          <thead>
            <tr className="border-y border-border bg-muted/40">
              <Th><span className="sr-only">Select</span></Th>
              <Th sort={sort === 'name' ? 'ascending' : 'none'}><SortHeader label="Name" state={sort === 'name' ? 'asc' : 'none'} onClick={() => onSort('name')} /></Th>
              <Th>Email</Th>
              <Th>Zone</Th>
              <Th>Designation</Th>
              <Th>Age Range</Th>
              {details ? (<><Th>Phone</Th><Th>Country</Th><Th>KingsChat</Th><Th>Registration</Th><Th>QR Code</Th><Th>Kings Pass</Th></>) : null}
              <Th>Payment Status</Th>
              <Th>KingsPass</Th>
              <Th className="text-center">Actions</Th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((row) => (
              <tr key={row.id} className={cn('align-middle transition-colors hover:bg-muted/30', selected.has(row.id) && 'bg-primary/[0.04]')}>
                <td className={cell}><input type="checkbox" aria-label={`Select ${fullName(row)}`} checked={selected.has(row.id)} onChange={() => onToggleRow(row)} className="size-4 accent-primary" /></td>
                <td className={cell}>
                  <div className="flex min-w-0 items-center gap-2.5">
                    <Avatar id={row.id} first={row.first_name} last={row.surname} className="size-7 shrink-0 text-[11px]" />
                    <span className={cn('font-semibold', wide ? 'whitespace-nowrap' : 'min-w-0 truncate')} title={fullName(row)}>{fullName(row)}</span>
                  </div>
                </td>
                <td className={cn(cell, 'text-foreground/80', !wide && 'truncate')} title={row.email ?? undefined}>{row.email ?? '—'}</td>
                <td className={cn(cell, !wide && 'truncate')} title={row.zone_name}>{row.zone_name}</td>
                <td className={cn(cell, !wide && 'truncate')} title={row.designation ?? undefined}>{row.designation ?? '—'}</td>
                <td className={cn(cell, 'whitespace-nowrap')}>{row.age_group ?? '—'}</td>
                {details ? (
                  <>
                    <td className={cn(cell, 'whitespace-nowrap')}>{row.phone ?? '—'}</td>
                    <td className={cn(cell, 'whitespace-nowrap')}>{row.country ?? '—'}</td>
                    <td className={cn(cell, 'whitespace-nowrap')}>{row.kingschat_username ?? '—'}</td>
                    <td className={cell}><RegistrationBadge status={row.registration_status} /></td>
                    <td className={cell}><QrBadge status={row.qr_status} /></td>
                    <td className={cell}><ToolsPassBadge status={row.tools_pass_status} /></td>
                  </>
                ) : null}
                <td className={cell}><PaymentBadge status={row.payment_status} pending={pendingIds.has(row.id)} /></td>
                <td className={cell}><KingspassBadge status={row.kingspass_status} /></td>
                <td className="px-1 py-3 text-center">
                  <ActionMenu label={`Actions for ${fullName(row)}`} trigger={<MoreHorizontal aria-hidden className="size-4" />} triggerClassName={cn('mx-auto grid size-8 place-items-center rounded-full hover:bg-muted', focusRing)} actions={rowActions(props, row)} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}