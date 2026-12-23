import { ChevronDown, Eye, Send, CheckCheck } from 'lucide-react'

import { Avatar } from '@/features/participants/hq/DelegateBadges'
import { ActionMenu } from '@/features/participants/hq/ActionMenu'
import { cn } from '@/lib/utils'
import { PassBadge, type PassRow } from './status'

interface Props {
  rows: PassRow[]
  /** Number shown against the first row of this page */
  start: number
  selected: ReadonlySet<string>
  openId: string | null
  allChosen: boolean
  busy: boolean
  onToggleAll: () => void
  onToggle: (id: string) => void
  onView: (id: string) => void
  onIssue: (row: PassRow) => void
  onMarkIssued: (row: PassRow) => void
}

const cell = 'px-2.5 py-3'
const name = (r: PassRow) => `${r.first_name} ${r.surname}`

export function KingsPassTable({ rows, start, selected, openId, allChosen, busy, onToggleAll, onToggle, onView, onIssue, onMarkIssued }: Props) {
  const menu = (r: PassRow) => (
    <ActionMenu
      label={`Actions for ${name(r)}`}
      trigger={<>View <ChevronDown aria-hidden className="size-3.5" /></>}
      triggerClassName="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg border border-border bg-white px-2.5 text-xs font-semibold text-primary hover:bg-muted/40"
      actions={[
        { label: 'View details', icon: Eye, onSelect: () => onView(r.id) },
        { label: r.pass === 'failed' ? 'Retry issuance' : 'Issue Kings Pass', icon: Send, onSelect: () => onIssue(r), disabled: busy || r.pass === 'issued' || r.pass === 'attention' },
        { label: 'Mark as issued', icon: CheckCheck, onSelect: () => onMarkIssued(r), disabled: busy || r.pass === 'issued' },
      ]}
    />
  )
  const check = (r: PassRow) => (
    <input type="checkbox" aria-label={`Select ${name(r)}`} disabled={r.pass === 'issued'} checked={r.pass !== 'issued' && selected.has(r.id)} onChange={() => onToggle(r.id)} className="size-4 shrink-0 accent-primary disabled:opacity-40" />
  )

  return (
    <div className="@container">
      {/* Narrow: one card per delegate */}
      <div className="@3xl:hidden">
        <label className="flex items-center gap-3 border-t border-border bg-muted/40 px-4 py-2.5 text-xs font-semibold">
          <input type="checkbox" checked={allChosen} onChange={onToggleAll} className="size-4 accent-primary" /> Select all eligible
        </label>
        <ul className="divide-y divide-border">
          {rows.map((r) => (
            <li key={r.id} className="grid gap-3 p-4">
              <div className="flex items-center gap-3">
                {check(r)}
                <Avatar id={r.id} first={r.first_name} last={r.surname} />
                <button type="button" onClick={() => onView(r.id)} className="min-w-0 flex-1 text-left">
                  <span className="block font-semibold break-words">{name(r)}</span>
                  <span className="block text-xs break-all text-muted-foreground">{r.email ?? 'No email'}</span>
                </button>
                {menu(r)}
              </div>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 pl-7 text-sm">
                {[['Designation', r.designation], ['Phone', r.phone], ['KingsChat', r.kingschat_username]].map(([term, value]) => (
                  <div key={term} className="min-w-0"><dt className="text-xs text-muted-foreground">{term}</dt><dd className="font-medium break-all">{value ?? '—'}</dd></div>
                ))}
                <div><dt className="text-xs text-muted-foreground">Status</dt><dd><PassBadge status={r.pass} /></dd></div>
              </dl>
            </li>
          ))}
        </ul>
      </div>

      <div className="hidden overflow-x-auto @3xl:block">
        <table className="w-full min-w-[56rem] text-left text-sm">
          <thead>
            <tr className="border-y border-border bg-muted/40 text-xs text-foreground/80">
              <th className={cell}><input type="checkbox" aria-label="Select all eligible" checked={allChosen} onChange={onToggleAll} className="size-4 accent-primary" /></th>
              {['#', 'Name', 'Designation', 'Phone', 'Email', 'KingsChat', 'Status', 'Action'].map((h) => <th key={h} scope="col" className={cn(cell, 'font-semibold')}>{h}</th>)}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((r, i) => (
              <tr key={r.id} className={cn('hover:bg-muted/30', (selected.has(r.id) || openId === r.id) && 'bg-primary/[0.05]')}>
                <td className={cell}>{check(r)}</td>
                <td className={cn(cell, 'text-muted-foreground tabular-nums')}>{start + i}</td>
                <td className={cell}>
                  <button type="button" onClick={() => onView(r.id)} className="flex items-center gap-2.5 font-semibold whitespace-nowrap hover:text-primary">
                    <Avatar id={r.id} first={r.first_name} last={r.surname} className="size-7" />
                    {name(r)}
                  </button>
                </td>
                <td className={cell}>{r.designation ?? '—'}</td>
                <td className={cn(cell, 'whitespace-nowrap')}>{r.phone ?? '—'}</td>
                <td className={cn(cell, 'max-w-44 truncate')} title={r.email ?? undefined}>{r.email ?? '—'}</td>
                <td className={cn(cell, 'max-w-32 truncate')}>{r.kingschat_username ?? '—'}</td>
                <td className={cell}><PassBadge status={r.pass} /></td>
                <td className={cell}>{menu(r)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}