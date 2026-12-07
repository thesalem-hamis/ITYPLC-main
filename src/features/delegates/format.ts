/** Pure helpers for the zone delegates page. */
export type Tone = 'green' | 'red' | 'amber' | 'blue' | 'grey'

export interface StatusLabel {
  label: string
  tone: Tone
}

export function paymentStatus(status: string): StatusLabel {
  if (status === 'paid') return { label: 'Paid', tone: 'green' }
  if (status === 'refunded') return { label: 'Refunded', tone: 'amber' }
  return { label: 'Unpaid', tone: 'red' }
}

export function registrationStatus(status: string): StatusLabel {
  if (status === 'registered') return { label: 'Registered', tone: 'green' }
  if (status === 'cancelled') return { label: 'Cancelled', tone: 'red' }
  return { label: 'Pending', tone: 'amber' }
}

/** Only paid delegates are included in the KingsPass export, so payment decides eligibility. */
export function kingsPassStatus(kingspass: string, payment: string): StatusLabel {
  if (kingspass === 'success') return { label: 'Success', tone: 'green' }
  if (kingspass === 'pending') return { label: 'Exported', tone: 'blue' }
  return payment === 'paid' ? { label: 'Eligible', tone: 'green' } : { label: 'Not eligible', tone: 'grey' }
}

export function toolsPassStatus(status: string): StatusLabel {
  if (status === 'activated') return { label: 'Activated', tone: 'green' }
  if (status === 'approved') return { label: 'Approved', tone: 'blue' }
  if (status === 'failed') return { label: 'Failed', tone: 'red' }
  return { label: 'Pending approval', tone: 'grey' }
}

export function sourceLabel(source: string) {
  if (source === 'public') return 'Registration link'
  if (source === 'zone_ui') return 'Website / UI'
  return 'Bulk upload'
}

export function initials(first: string, last: string) {
  return `${first.trim().charAt(0)}${last.trim().charAt(0)}`.toUpperCase() || '?'
}

const date = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
const time = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true })

export const formatDate = (iso: string) => date.format(new Date(iso))
export const formatTime = (iso: string) => time.format(new Date(iso))
export const formatDateTime = (iso: string) => `${formatDate(iso)} • ${formatTime(iso)}`

/** Page numbers to show (zero based), with "gap" where numbers are skipped. */
export function pageList(page: number, pages: number): (number | 'gap')[] {
  const wanted = new Set([0, pages - 1, page - 1, page, page + 1])
  if (page < 3) [1, 2, 3].forEach((n) => wanted.add(n))
  if (page > pages - 4) [pages - 2, pages - 3, pages - 4].forEach((n) => wanted.add(n))
  const shown = [...wanted].filter((n) => n >= 0 && n < pages).sort((a, b) => a - b)
  return shown.flatMap((n, i) => (i > 0 && n - shown[i - 1] > 1 ? ['gap' as const, n] : [n]))
}

/** Quotes a CSV cell and stops spreadsheet apps from running it as a formula. */
export function csvCell(value: unknown) {
  let text = String(value ?? '')
  // A leading + is normal for phone numbers, so only a + followed by non-phone characters is escaped
  if (/^[=@\t\r]/.test(text) || /^[+-](?![\d\s()-]*$)/.test(text)) text = `'${text}`
  return `"${text.replace(/"/g, '""')}"`
}