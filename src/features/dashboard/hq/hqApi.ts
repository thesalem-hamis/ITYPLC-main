import { supabase } from '@/lib/supabase'
import { DESIGNATIONS } from '@/types/domain'

/** Counts only delegates who are actually registered (not cancelled or pending). */
const registeredHead = () => supabase.from('registrations').select('id', { count: 'exact', head: true }).eq('registration_status', 'registered')

export interface HqSummary {
  registered: number
  paid: number
  unpaid: number
  zones: number
  /** Registered delegates per designation, largest first (zero counts omitted) */
  categories: { label: string; count: number }[]
}

export async function fetchHqSummary(): Promise<HqSummary> {
  const [registered, paid, unpaid, zones, categories] = await Promise.all([
    registeredHead(),
    registeredHead().eq('payment_status', 'paid'),
    registeredHead().eq('payment_status', 'unpaid'),
    supabase.from('zones').select('id', { count: 'exact', head: true }),
    // One exact count per designation: a single select would be cut off at 1,000 rows.
    Promise.all(
      DESIGNATIONS.map(async (label) => {
        const result = await registeredHead().eq('designation', label)
        if (result.error) throw result.error
        return { label: label as string, count: result.count ?? 0 }
      }),
    ),
  ])
  for (const result of [registered, paid, unpaid, zones]) if (result.error) throw result.error
  return {
    registered: registered.count ?? 0,
    paid: paid.count ?? 0,
    unpaid: unpaid.count ?? 0,
    zones: zones.count ?? 0,
    categories: categories.filter((item) => item.count > 0).sort((a, b) => b.count - a.count),
  }
}

export interface DailyPoint {
  /** Local calendar day, YYYY-MM-DD */
  day: string
  /** New registrations that day */
  registered: number
  /** Payments confirmed that day */
  paid: number
}

const localDay = (date: Date) => date.toLocaleDateString('en-CA')

async function pageAll<T>(run: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await run(from, from + 999)
    if (error) throw error
    rows.push(...(data ?? []))
    if (!data || data.length < 1000) return rows
  }
}

/**
 * Registrations and confirmed payments per day for the last `days` days, oldest first.
 * Delegates marked paid with no confirmation time are counted on the day they registered.
 */
export async function fetchHqDaily(days = 90): Promise<DailyPoint[]> {
  const start = new Date()
  start.setHours(0, 0, 0, 0)
  start.setDate(start.getDate() - (days - 1))
  const startIso = start.toISOString()

  const [created, confirmed] = await Promise.all([
    pageAll((from, to) =>
      supabase.from('registrations').select('created_at, payment_status, payment_confirmed_at').eq('registration_status', 'registered').gte('created_at', startIso).order('id').range(from, to),
    ),
    pageAll((from, to) =>
      supabase.from('registrations').select('payment_confirmed_at').eq('registration_status', 'registered').eq('payment_status', 'paid').gte('payment_confirmed_at', startIso).order('id').range(from, to),
    ),
  ])

  const buckets = new Map<string, DailyPoint>()
  for (let i = 0; i < days; i += 1) {
    const day = new Date(start)
    day.setDate(start.getDate() + i)
    const key = localDay(day)
    buckets.set(key, { day: key, registered: 0, paid: 0 })
  }
  for (const row of created) {
    const bucket = buckets.get(localDay(new Date(row.created_at)))
    if (!bucket) continue
    bucket.registered += 1
    if (row.payment_status === 'paid' && !row.payment_confirmed_at) bucket.paid += 1
  }
  for (const row of confirmed) {
    if (!row.payment_confirmed_at) continue
    const bucket = buckets.get(localDay(new Date(row.payment_confirmed_at)))
    if (bucket) bucket.paid += 1
  }
  return [...buckets.values()]
}

export type ActivityKind = 'payment' | 'upload' | 'registration'

export interface HqActivity {
  id: string
  kind: ActivityKind
  at: string
  text: string
}

export async function fetchHqActivity(): Promise<HqActivity[]> {
  const [submissions, topUps, imports, registrations, zones] = await Promise.all([
    supabase.from('payment_submissions').select('id, zone_id, confirmed_at').eq('status', 'confirmed').not('confirmed_at', 'is', null).order('confirmed_at', { ascending: false }).limit(5),
    supabase.from('zone_registration_payments').select('id, zone_id, confirmed_at').eq('status', 'confirmed').not('confirmed_at', 'is', null).order('confirmed_at', { ascending: false }).limit(5),
    supabase.from('import_batches').select('id, zone_id, imported_rows, created_at').eq('status', 'completed').order('created_at', { ascending: false }).limit(5),
    supabase.from('registrations').select('id, first_name, surname, created_at').order('created_at', { ascending: false }).limit(5),
    supabase.from('zones').select('id, name'),
  ])
  for (const result of [submissions, topUps, imports, registrations, zones]) if (result.error) throw result.error

  const zoneName = new Map((zones.data ?? []).map((zone) => [zone.id, zone.name]))
  const nameOf = (id: string) => zoneName.get(id) ?? 'a zone'

  const items: HqActivity[] = [
    ...(submissions.data ?? []).map((row) => ({ id: `sub-${row.id}`, kind: 'payment' as const, at: row.confirmed_at ?? '', text: `Payment approved for ${nameOf(row.zone_id)}` })),
    ...(topUps.data ?? []).map((row) => ({ id: `top-${row.id}`, kind: 'payment' as const, at: row.confirmed_at ?? '', text: `Voucher top-up approved for ${nameOf(row.zone_id)}` })),
    ...(imports.data ?? []).map((row) => ({
      id: `imp-${row.id}`,
      kind: 'upload' as const,
      at: row.created_at,
      text: `Bulk upload completed: ${row.imported_rows.toLocaleString()} delegates (${nameOf(row.zone_id)})`,
    })),
    ...(registrations.data ?? []).map((row) => ({ id: `reg-${row.id}`, kind: 'registration' as const, at: row.created_at, text: `New registration: ${row.first_name} ${row.surname}` })),
  ]
  return items.filter((item) => item.at).sort((a, b) => Date.parse(b.at) - Date.parse(a.at)).slice(0, 6)
}
