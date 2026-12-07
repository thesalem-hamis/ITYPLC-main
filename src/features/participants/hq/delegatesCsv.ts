import type { ParticipantRow } from '../api'

const HEADER = ['Name', 'Email', 'Phone', 'Country', 'KingsChat', 'Zone', 'Designation', 'Age Range', 'Registration Status', 'Payment Status', 'KingsPass Status', 'QR Status', 'Kings Pass Status', 'Source', 'Registered']

/** Spreadsheet apps run cells that start with these as formulas, so defuse anything a delegate typed. */
const safe = (value: unknown) => {
  const text = String(value ?? '')
  return /^[=+\-@\t\r]/.test(text) ? `'${text}` : text
}

export function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((row) => row.map((cell) => `"${safe(cell).replace(/"/g, '""')}"`).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

export function exportDelegates(filename: string, delegates: ParticipantRow[]) {
  downloadCsv(filename, [
    HEADER,
    ...delegates.map((d) => [
      `${d.first_name} ${d.surname}`.trim(),
      d.email ?? '',
      d.phone ?? '',
      d.country ?? '',
      d.kingschat_username ?? '',
      d.zone_name,
      d.designation ?? '',
      d.age_group ?? '',
      d.registration_status,
      d.payment_status,
      d.kingspass_status,
      d.qr_status,
      d.tools_pass_status,
      d.registration_source,
      d.created_at,
    ]),
  ])
}
