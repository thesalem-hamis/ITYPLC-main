import { supabase } from '@/lib/supabase'
import type { RegistrationRow } from './stats'

// Row Level Security limits every query here to the signed-in staff member's zone.

export interface ActivityItem {
  id: string
  type: 'delegate' | 'payment' | 'upload' | 'voucher'
  title: string
  /** ISO timestamp */
  at: string
}

const PAGE_SIZE = 1000

/** Every registered delegate's designation and date, fetched in pages because the API caps each response. */
export async function fetchRegistrationRows(): Promise<RegistrationRow[]> {
  const rows: RegistrationRow[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    const { data, error } = await supabase
      .from('registrations')
      .select('designation, created_at')
      .eq('registration_status', 'registered')
      .order('created_at')
      .order('id')
      .range(from, from + PAGE_SIZE - 1)
    if (error) throw error
    rows.push(...(data ?? []))
    if ((data?.length ?? 0) < PAGE_SIZE) return rows
  }
}

export async function fetchRecentActivity(limit = 5): Promise<ActivityItem[]> {
  const [delegates, payments, uploads, allocations] = await Promise.all([
    supabase
      .from('registrations')
      .select('id, first_name, surname, created_at')
      // Bulk uploads get one entry for the whole batch, not one per delegate
      .neq('registration_source', 'zone_bulk_upload')
      .order('created_at', { ascending: false })
      .limit(limit),
    supabase
      .from('payment_submissions')
      .select('id, created_at, confirmed_at, correction_requested_at')
      .order('updated_at', { ascending: false })
      .limit(limit),
    supabase
      .from('import_batches')
      .select('id, imported_rows, created_at, completed_at')
      .gt('imported_rows', 0)
      .order('created_at', { ascending: false })
      .limit(limit),
    supabase
      .from('registration_allocations')
      .select('id, allocated_spaces, created_at')
      .eq('status', 'approved')
      .order('created_at', { ascending: false })
      .limit(limit),
  ])
  for (const result of [delegates, payments, uploads, allocations]) if (result.error) throw result.error

  const items: ActivityItem[] = [
    ...(delegates.data ?? []).map((row) => ({
      id: `delegate-${row.id}`,
      type: 'delegate' as const,
      title: `${row.first_name} ${row.surname} registered`,
      at: row.created_at,
    })),
    ...(payments.data ?? []).flatMap((row) => {
      const events: ActivityItem[] = [{ id: `payment-${row.id}`, type: 'payment', title: 'Payment submitted', at: row.created_at }]
      if (row.correction_requested_at)
        events.push({ id: `correction-${row.id}`, type: 'payment', title: 'Payment correction requested', at: row.correction_requested_at })
      if (row.confirmed_at)
        events.push({ id: `confirmed-${row.id}`, type: 'payment', title: 'Payment confirmed', at: row.confirmed_at })
      return events
    }),
    ...(uploads.data ?? []).map((row) => ({
      id: `upload-${row.id}`,
      type: 'upload' as const,
      title: `Bulk upload: ${row.imported_rows} added`,
      at: row.completed_at ?? row.created_at,
    })),
    ...(allocations.data ?? []).map((row) => ({
      id: `voucher-${row.id}`,
      type: 'voucher' as const,
      title: `${row.allocated_spaces} spaces allocated`,
      at: row.created_at,
    })),
  ]

  return items.sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, limit)
}
