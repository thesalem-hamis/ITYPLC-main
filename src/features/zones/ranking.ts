import type { ZoneStats } from '@/features/dashboard/hqApi'

export interface RankedZone extends ZoneStats {
  rank: number
  paidPercent: number
}

// Standard competition ranking by registrations: zones with the same total share a rank.
export function rankZones(zones: readonly ZoneStats[]): RankedZone[] {
  const sorted = [...zones].sort((a, b) => b.total - a.total || a.name.localeCompare(b.name))
  return sorted.map((zone) => ({
    ...zone,
    rank: 1 + sorted.filter((other) => other.total > zone.total).length,
    paidPercent: zone.total > 0 ? Math.round((zone.paid / zone.total) * 100) : 0,
  }))
}
