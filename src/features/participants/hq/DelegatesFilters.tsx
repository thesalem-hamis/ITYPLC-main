import { ChevronDown, RotateCcw, Search } from 'lucide-react'
import type { ChangeEvent, ReactNode } from 'react'

import { cn } from '@/lib/utils'
import { DESIGNATIONS } from '@/types/domain'
import { hasAnyFilter, type FilterState } from './filterState'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const pill = 'rounded-full border border-border bg-white'

function FilterSelect({ label, value, onChange, children, className }: { label: string; value: string; onChange: (value: string) => void; children: ReactNode; className?: string }) {
  return (
    <div className={cn('relative min-w-0', className)}>
      <select
        aria-label={label}
        value={value}
        onChange={(event: ChangeEvent<HTMLSelectElement>) => onChange(event.target.value)}
        className={cn(pill, 'h-10 w-full appearance-none truncate pr-9 pl-4 text-sm transition-colors hover:bg-muted/40', focusRing)}
      >
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  )
}

interface Props {
  value: FilterState
  onChange: (patch: Partial<FilterState>) => void
  /** Search button / Enter: apply the typed search straight away */
  onSubmit: () => void
  onReset: () => void
  zones: { id: string; name: string }[]
}

export function DelegatesFilters({ value, onChange, onSubmit, onReset, zones }: Props) {
  return (
    <form
      role="search"
      aria-label="Search and filter delegates"
      onSubmit={(event) => {
        event.preventDefault()
        onSubmit()
      }}
      className="grid gap-3 rounded-2xl border border-border bg-white p-4 sm:p-5"
    >
      {/* Row 1: search */}
      <div className="relative">
        <Search aria-hidden className="pointer-events-none absolute top-1/2 left-4 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
        <input
          type="search"
          aria-label="Search delegates"
          placeholder="Search by name, email, phone or KingsPass ID…"
          value={value.search}
          onChange={(event) => onChange({ search: event.target.value })}
          className={cn(pill, 'h-11 w-full bg-muted/30 pr-4 pl-11 text-sm placeholder:text-muted-foreground', focusRing)}
        />
      </div>

      {/* Row 2: four selects, then Reset / Search on the same line (xl and up) */}
      <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-[repeat(4,minmax(0,1fr))_auto_auto]">
        <FilterSelect label="Zone" value={value.zone} onChange={(zone) => onChange({ zone })}>
          <option value="all">All Zones</option>
          {zones.map((zone) => (
            <option key={zone.id} value={zone.id}>
              {zone.name}
            </option>
          ))}
        </FilterSelect>

        <FilterSelect label="Designation" value={value.designation} onChange={(designation) => onChange({ designation })}>
          <option value="all">All Designations</option>
          {DESIGNATIONS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </FilterSelect>

        <FilterSelect label="Payment status" value={value.payment} onChange={(payment) => onChange({ payment: payment as FilterState['payment'] })}>
          <option value="all">Payment Status</option>
          <option value="paid">Paid</option>
          <option value="unpaid">Unpaid</option>
          <option value="refunded">Refunded</option>
        </FilterSelect>

        <FilterSelect label="KingsPass status" value={value.kingspass} onChange={(kingspass) => onChange({ kingspass: kingspass as FilterState['kingspass'] })}>
          <option value="all">KingsPass Status</option>
          <option value="not_exported">Not exported</option>
          <option value="pending">Pending</option>
          <option value="success">Success</option>
        </FilterSelect>

        {/* Below xl this group wraps onto its own right-aligned line; at xl it dissolves into the grid above */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 sm:col-span-2 lg:col-span-4 xl:contents">
          <button
            type="button"
            onClick={onReset}
            disabled={!hasAnyFilter(value)}
            className={cn(pill, 'inline-flex h-10 items-center justify-center gap-2 border-primary/40 px-5 text-sm font-medium text-primary transition-colors hover:bg-primary/5 disabled:border-border disabled:text-muted-foreground disabled:opacity-60 max-sm:flex-1', focusRing)}
          >
            <RotateCcw aria-hidden className="size-4" />
            Reset
          </button>

          <button
            type="submit"
            className={cn('inline-flex h-10 items-center justify-center gap-2 rounded-full bg-primary px-6 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 max-sm:flex-1', focusRing)}
          >
            <Search aria-hidden className="size-4" />
            Search
          </button>
        </div>
      </div>
    </form>
  )
}