import type { ZoneAllocation } from '@/features/allocations/api'
import { ZONES_QUERY_KEY, type ZoneAnalytics, type ZoneRow } from '@/features/zones/api'
import { supabase } from '@/lib/supabase'

/** Active: activated and switched on. Pending: switched on but the zone has not been activated yet. Inactive: switched off. */
export type ZoneStatus = 'active' | 'pending' | 'inactive'

export interface DirectoryZone extends ZoneRow {
  is_active: boolean
}

/** Under the zones key, so anything that already refreshes zones refreshes this too. */
export const ZONE_DIRECTORY_KEY = [...ZONES_QUERY_KEY, 'directory'] as const

export async function fetchZoneDirectory(): Promise<DirectoryZone[]> {
  const { data, error } = await supabase
    .from('zones')
    .select('id, name, zone_id_code, is_activated, is_active, activated_at, admin_email')
    .order('zone_id_code', { ascending: true })
  if (error) throw error
  return data
}

export const zoneStatus = (zone: Pick<DirectoryZone, 'is_active' | 'is_activated'>): ZoneStatus =>
  !zone.is_active ? 'inactive' : zone.is_activated ? 'active' : 'pending'

export const STATUS_LABEL: Record<ZoneStatus, string> = { active: 'Active', pending: 'Pending', inactive: 'Inactive' }

export interface ZoneSummary {
  zone: DirectoryZone
  analytics: ZoneAnalytics | undefined
  status: ZoneStatus
  registered: number
  /** 2027 delegate target for the zone (0 = none set). Zones may exceed it. */
  target: number
  paid: number
  unpaid: number
  pending: number
  managers: number
  cellLeaders: number
  /** Espees HQ has confirmed from this zone */
  espees: number
  /** Share of registered delegates who have paid, 0 to 100 */
  rate: number
}

export function buildZoneRows(
  directory: DirectoryZone[],
  analytics: ZoneAnalytics[],
  allocations: ZoneAllocation[],
  targets: readonly { zone_id: string; target: number }[] = [],
): ZoneSummary[] {
  const stats = new Map(analytics.map((row) => [row.zone_id, row]))
  const espees = new Map(allocations.map((row) => [row.zone_id, Number(row.confirmed_amount)]))
  const targetByZone = new Map(targets.map((row) => [row.zone_id, row.target]))
  return directory.map((zone) => {
    const row = stats.get(zone.id)
    const registered = row?.total_registered ?? 0
    const paid = row?.paid ?? 0
    return {
      zone,
      analytics: row,
      status: zoneStatus(zone),
      registered,
      target: targetByZone.get(zone.id) ?? 0,
      paid,
      unpaid: row?.unpaid ?? 0,
      pending: row?.pending ?? 0,
      managers: row?.zone_managers ?? 0,
      cellLeaders: row?.cell_leaders ?? 0,
      espees: espees.get(zone.id) ?? 0,
      rate: registered > 0 ? Math.round((paid / registered) * 100) : 0,
    }
  })
}

export type ZoneSortKey = 'code' | 'name' | 'registered' | 'paid' | 'unpaid' | 'cellLeaders'
export interface ZoneSort {
  key: ZoneSortKey
  dir: 'asc' | 'desc'
}

export function sortZones(rows: ZoneSummary[], sort: ZoneSort): ZoneSummary[] {
  const factor = sort.dir === 'asc' ? 1 : -1
  const text = (a: string, b: string) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' })
  return [...rows].sort((a, b) => {
    switch (sort.key) {
      case 'code':
        return factor * text(a.zone.zone_id_code ?? '', b.zone.zone_id_code ?? '')
      case 'name':
        return factor * text(a.zone.name, b.zone.name)
      default:
        return factor * (a[sort.key] - b[sort.key]) || text(a.zone.name, b.zone.name)
    }
  })
}

export type PaymentFilter = 'all' | 'unpaid' | 'paid' | 'empty'

export interface ZoneFilterState {
  search: string
  status: 'all' | ZoneStatus
  payment: PaymentFilter
}

export function filterZones(rows: ZoneSummary[], f: ZoneFilterState, usePayment: boolean): ZoneSummary[] {
  const term = f.search.trim().toLowerCase()
  return rows.filter((row) => {
    if (f.status !== 'all' && row.status !== f.status) return false
    if (usePayment) {
      if (f.payment === 'unpaid' && row.unpaid === 0) return false
      if (f.payment === 'paid' && !(row.registered > 0 && row.unpaid === 0)) return false
      if (f.payment === 'empty' && row.registered !== 0) return false
    }
    return !term || `${row.zone.zone_id_code ?? ''} ${row.zone.name}`.toLowerCase().includes(term)
  })
}

export const ZONE_PAGE_SIZES = [5, 10, 25, 50] as const
