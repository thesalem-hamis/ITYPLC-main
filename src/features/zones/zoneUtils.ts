import type { ZoneAnalytics, ZoneRow } from './api'

export type ZoneStatus = 'active' | 'pending' | 'inactive'
export type PaymentFilter = 'all' | 'cleared' | 'owing' | 'none'

export interface ZoneOverviewRow {
  id: string
  zoneIdCode: string
  name: string
  status: ZoneStatus
  activatedAt: string | null
  adminEmail: string | null
  registrations: number
  paid: number
  unpaid: number
  zoneManagers: number
  cellLeaders: number
}

/**
 * Status comes from columns that already exist on `zones`:
 *  - inactive: is_active = false
 *  - pending:  is_active but the zone rep hasn't activated yet (is_activated = false)
 *  - active:   is_active and activated
 */
export function zoneStatus(zone: Pick<ZoneRow, 'is_active' | 'is_activated'>): ZoneStatus {
  if (!zone.is_active) return 'inactive'
  return zone.is_activated ? 'active' : 'pending'
}

export function buildZoneOverview(zones: ZoneRow[], analytics: ZoneAnalytics[]): ZoneOverviewRow[] {
  const byZone = new Map(analytics.map((row) => [row.zone_id, row]))
  return zones.map((zone) => {
    const stats = byZone.get(zone.id)
    return {
      id: zone.id,
      zoneIdCode: zone.zone_id_code ?? '—',
      name: zone.name,
      status: zoneStatus(zone),
      activatedAt: zone.activated_at,
      adminEmail: zone.admin_email,
      registrations: stats?.total_registered ?? 0,
      paid: stats?.paid ?? 0,
      unpaid: stats?.unpaid ?? 0,
      zoneManagers: stats?.zone_managers ?? 0,
      cellLeaders: stats?.cell_leaders ?? 0,
    }
  })
}

export function matchesPaymentFilter(row: ZoneOverviewRow, filter: PaymentFilter): boolean {
  switch (filter) {
    case 'cleared':
      return row.registrations > 0 && row.unpaid === 0
    case 'owing':
      return row.unpaid > 0
    case 'none':
      return row.registrations === 0
    default:
      return true
  }
}

export const STATUS_LABEL: Record<ZoneStatus, string> = {
  active: 'Active',
  pending: 'Pending',
  inactive: 'Inactive',
}

export function percent(part: number, whole: number): number {
  return whole > 0 ? Math.round((part / whole) * 100) : 0
}

function csvCell(value: string | number | null): string {
  let text = value === null ? '' : String(value)
  // Stop spreadsheet apps treating a cell as a formula
  if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

export function downloadZonesCsv(rows: ZoneOverviewRow[]): void {
  const header = ['Zone ID', 'Zone name', 'Status', 'Registrations', 'Paid', 'Unpaid', 'Zone managers', 'Cell leaders', 'Activated at', 'Admin email']
  const lines = rows.map((row) =>
    [
      row.zoneIdCode,
      row.name,
      STATUS_LABEL[row.status],
      row.registrations,
      row.paid,
      row.unpaid,
      row.zoneManagers,
      row.cellLeaders,
      row.activatedAt ?? '',
      row.adminEmail ?? '',
    ]
      .map(csvCell)
      .join(','),
  )
  const blob = new Blob(['\uFEFF' + [header.map(csvCell).join(','), ...lines].join('\r\n')], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `ityplc-zones-${new Date().toISOString().slice(0, 10)}.csv`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}

export function formatDate(value: string | null): string {
  if (!value) return '—'
  return new Date(value).toLocaleString()
}
