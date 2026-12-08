import type { ParticipantRow } from '@/features/participants/api'
import { csvCell, kingsPassStatus, paymentStatus, toolsPassStatus } from '@/features/delegates/format'
import { supabase } from '@/lib/supabase'

const BATCH = 1000

/** The directory view has no payment date, so it is read from registrations (HQ sees every zone). */
async function fetchPaymentDates() {
  const dates = new Map<string, string>()
  for (let from = 0; ; from += BATCH) {
    const { data, error } = await supabase
      .from('registrations')
      .select('id, payment_confirmed_at')
      .eq('payment_status', 'paid')
      .order('id')
      .range(from, from + BATCH - 1)
    if (error) throw error
    for (const row of data) if (row.payment_confirmed_at) dates.set(row.id, row.payment_confirmed_at)
    if (data.length < BATCH) return dates
  }
}

/** Same columns as the zone export, with the zone added after the delegate ID. */
export async function downloadHqDelegates(rows: ParticipantRow[], name: string) {
  const dates = await fetchPaymentDates()
  const header = ['Delegate Name', 'Delegate ID', 'Zone', 'Registration Category', 'Email', 'Phone', 'Payment Status', 'Payment Date', 'QR Code Status', 'Kings Pass Status', 'KingsPass Status']
  const lines = rows.map((row) => [
    `${row.first_name} ${row.surname}`.trim(),
    row.id,
    row.zone_name,
    row.designation,
    row.email,
    row.phone,
    paymentStatus(row.payment_status).label,
    dates.get(row.id),
    row.qr_status === 'issued' ? 'Issued' : 'Pending',
    toolsPassStatus(row.tools_pass_status).label,
    kingsPassStatus(row.kingspass_status, row.payment_status).label,
  ])
  const csv = [header, ...lines].map((line) => line.map(csvCell).join(',')).join('\r\n')
  const url = URL.createObjectURL(new Blob(['﻿', csv], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = `${name}-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}
