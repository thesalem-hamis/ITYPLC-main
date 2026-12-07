import { Layers, Search } from 'lucide-react'
import { useMemo, useState } from 'react'

import { Input } from '@/components/ui/input'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { FilterSelect } from '@/features/delegates/FilterSelect'
import type { Tone } from '@/features/delegates/format'
import { StatusBadge } from '@/features/delegates/StatusBadge'
import { PanelHeading, panelClass } from './PanelHeading'
import { allocationStatus, type AllocationStatus, type ZoneAllocation } from '@/features/allocations/api'

const statusLabel: Record<AllocationStatus, string> = {
  exhausted: 'Exhausted',
  approaching: 'Approaching limit',
  healthy: 'Healthy',
  unallocated: 'No allocation',
}

const statusTone: Record<AllocationStatus, Tone> = {
  exhausted: 'red',
  approaching: 'amber',
  healthy: 'green',
  unallocated: 'grey',
}

const statusOptions = [{ value: 'all', label: 'All statuses' }, ...Object.entries(statusLabel).map(([value, label]) => ({ value, label }))]

interface Props {
  rows: ZoneAllocation[] | undefined
  loading: boolean
  failed: boolean
}

/** Per-zone Espee allocation, kept from the previous dashboard so nothing HQ relied on is lost. */
export function ZoneAllocationPanel({ rows, loading, failed }: Props) {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | AllocationStatus>('all')
  const all = useMemo(() => rows ?? [], [rows])

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return all.filter((zone) => {
      if (statusFilter !== 'all' && allocationStatus(zone) !== statusFilter) return false
      return !term || `${zone.zone_name} ${zone.zone_id_code ?? ''}`.toLowerCase().includes(term)
    })
  }, [all, search, statusFilter])

  const totals = useMemo(() => {
    const withAllocation = all.filter((zone) => zone.approved_spaces > 0)
    return {
      zones: withAllocation.length,
      approved: withAllocation.reduce((sum, zone) => sum + zone.approved_spaces, 0),
      used: withAllocation.reduce((sum, zone) => sum + zone.used_spaces, 0),
      remaining: withAllocation.reduce((sum, zone) => sum + zone.remaining_spaces, 0),
      approaching: withAllocation.filter((zone) => allocationStatus(zone) === 'approaching').length,
      exhausted: withAllocation.filter((zone) => allocationStatus(zone) === 'exhausted').length,
    }
  }, [all])

  return (
    <section aria-labelledby="allocation-heading" className={`${panelClass} grid gap-4`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <PanelHeading id="allocation-heading" icon={Layers} title="Zone Allocation" />
          <p className="mt-1 text-sm text-muted-foreground">
            {totals.zones} zone(s) with approved Espees · {totals.approved.toLocaleString()} allocated · {totals.used.toLocaleString()} used · {totals.remaining.toLocaleString()} remaining
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <StatusBadge label={`${totals.approaching} approaching`} tone="amber" />
          <StatusBadge label={`${totals.exhausted} exhausted`} tone="red" />
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-[minmax(12rem,1fr)_auto]">
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input type="search" aria-label="Search zones" placeholder="Search zones" value={search} onChange={(event) => setSearch(event.target.value)} className="rounded-full pl-10" />
        </div>
        <FilterSelect label="Filter by allocation status" value={statusFilter} options={statusOptions} onChange={(value) => setStatusFilter(value as typeof statusFilter)} className="min-w-48" />
      </div>

      {failed ? <p role="alert" className="text-sm text-destructive">Zone allocations could not be loaded.</p> : null}
      {loading ? <p className="text-sm text-muted-foreground">Loading zone allocations…</p> : null}
      {rows && filtered.length === 0 ? <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No zones match these filters.</p> : null}

      {filtered.length > 0 ? (
        <div className="max-h-[28rem] overflow-auto rounded-xl border border-border">
          <Table className="min-w-[52rem]">
            <TableHeader>
              <TableRow className="bg-muted/40">
                <TableHead className="pl-4">Zone</TableHead>
                <TableHead className="text-right">Confirmed payment</TableHead>
                <TableHead className="text-right">Approved Espees</TableHead>
                <TableHead className="text-right">Used Espees</TableHead>
                <TableHead className="text-right">Remaining Espees</TableHead>
                <TableHead className="pr-4">Status</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((zone) => {
                const status = allocationStatus(zone)
                return (
                  <TableRow key={zone.zone_id}>
                    <TableCell className="pl-4 font-medium">
                      {zone.zone_name}
                      {zone.zone_id_code ? <span className="block text-xs text-muted-foreground">{zone.zone_id_code}</span> : null}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{zone.confirmed_amount.toLocaleString()}</TableCell>
                    <TableCell className="text-right tabular-nums">{zone.approved_spaces.toLocaleString()}</TableCell>
                    <TableCell className="text-right tabular-nums">{zone.used_spaces.toLocaleString()}</TableCell>
                    <TableCell className="text-right font-semibold tabular-nums">{zone.remaining_spaces.toLocaleString()}</TableCell>
                    <TableCell className="pr-4"><StatusBadge label={statusLabel[status]} tone={statusTone[status]} /></TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      ) : null}
    </section>
  )
}