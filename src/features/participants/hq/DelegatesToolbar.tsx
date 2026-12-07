import { ChevronDown, Download, Eye, EyeOff } from 'lucide-react'
import { useEffect, useRef } from 'react'

import { cn } from '@/lib/utils'
import { ActionMenu, type MenuAction } from './ActionMenu'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const pill = 'inline-flex h-10 items-center justify-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium transition-colors hover:bg-muted/40 disabled:cursor-not-allowed disabled:opacity-50'

interface Props {
  /** How many rows on this page are ticked, and how many rows the page has */
  ticked: number
  rowsOnPage: number
  onTogglePage: (checked: boolean) => void
  selectedCount: number
  onClearSelection: () => void
  bulkActions: MenuAction[]
  exportActions: MenuAction[]
  details: boolean
  onToggleDetails: () => void
  exporting: boolean
}

export function DelegatesToolbar({ ticked, rowsOnPage, onTogglePage, selectedCount, onClearSelection, bulkActions, exportActions, details, onToggleDetails, exporting }: Props) {
  const box = useRef<HTMLInputElement>(null)
  const all = rowsOnPage > 0 && ticked === rowsOnPage
  useEffect(() => {
    if (box.current) box.current.indeterminate = ticked > 0 && !all
  }, [ticked, all])

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium">
          <input ref={box} type="checkbox" checked={all} disabled={rowsOnPage === 0} onChange={(event) => onTogglePage(event.target.checked)} className="size-4 accent-primary" />
          Select All <span className="font-normal text-muted-foreground">(on this page)</span>
        </label>

        <ActionMenu
          label="Bulk actions"
          trigger={
            <>
              Bulk Actions{selectedCount > 0 ? ` (${selectedCount.toLocaleString()})` : ''}
              <ChevronDown aria-hidden className="size-4 text-muted-foreground" />
            </>
          }
          triggerClassName={cn(pill, focusRing)}
          actions={bulkActions}
          align="start"
          disabled={selectedCount === 0}
        />

        {selectedCount > 0 ? (
          <button type="button" onClick={onClearSelection} className={cn('text-sm font-semibold text-primary hover:underline', focusRing)}>
            Clear selection
          </button>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <ActionMenu
          label="Export delegates"
          trigger={
            <>
              <Download aria-hidden className="size-4" />
              {exporting ? 'Exporting…' : 'Export'}
              <ChevronDown aria-hidden className="size-4 text-muted-foreground" />
            </>
          }
          triggerClassName={cn(pill, focusRing)}
          actions={exportActions}
          disabled={exporting}
        />
        <button type="button" aria-pressed={details} onClick={onToggleDetails} className={cn(pill, focusRing, details && 'border-primary/40 bg-primary/5 text-primary')}>
          {details ? <EyeOff aria-hidden className="size-4" /> : <Eye aria-hidden className="size-4" />}
          {details ? 'Hide Details' : 'View Details'}
        </button>
      </div>
    </div>
  )
}
