import { supabase } from '@/lib/supabase'

export const COUNTS_QUERY_KEY = ['registration-counts'] as const

export interface RegistrationCounts {
  total: number
  paid: number
  unpaid: number
  website: number
  link: number
  bulk: number
  approvedSpaces: number
  usedSpaces: number
  remainingSpaces: number
}

// Row Level Security scopes every count to the signed-in staff member's zone, so these
// numbers cannot include another zone's participants.
export async function fetchRegistrationCounts(): Promise<RegistrationCounts> {
  const head = () => supabase.from('registrations').select('id', { count: 'exact', head: true }).eq('registration_status', 'registered')
  const [total, paid, unpaid, website, link, bulk] = await Promise.all([
    head(),
    head().eq('payment_status', 'paid'),
    head().eq('payment_status', 'unpaid'),
    head().eq('registration_source', 'zone_ui'),
    head().eq('registration_source', 'public'),
    head().eq('registration_source', 'zone_bulk_upload'),
  ])
  const capacity = await supabase
    .from('zone_registration_capacity')
    .select('approved_spaces, used_spaces')
    .maybeSingle()
  for (const result of [total, paid, unpaid, website, link, bulk, capacity]) if (result.error) throw result.error
  const approvedSpaces = capacity.data?.approved_spaces ?? 0
  const usedSpaces = capacity.data?.used_spaces ?? paid.count ?? 0
  return {
    total: total.count ?? 0,
    paid: paid.count ?? 0,
    unpaid: unpaid.count ?? 0,
    website: website.count ?? 0,
    link: link.count ?? 0,
    bulk: bulk.count ?? 0,
    approvedSpaces,
    usedSpaces,
    remainingSpaces: Math.max(approvedSpaces - usedSpaces, 0),
  }
}

export interface DelegateProgressRow {
  zone_id: string
  zone_name: string
  zone_id_code: string | null
  target: number
  registered: number
  remaining: number
  pct: number
}

/** Live target-vs-registered progress for every zone the signed-in user may see (RLS-scoped). */
export async function fetchDelegateProgress(): Promise<DelegateProgressRow[]> {
  const { data, error } = await supabase
    .from('zone_delegate_progress')
    .select('zone_id, zone_name, zone_id_code, target, registered, remaining, pct')
    .order('zone_id_code')
  if (error) throw error
  return data ?? []
}

/** One zone's live target progress (HQ may view any zone). */
export async function fetchZoneDelegateProgress(zoneId: string): Promise<DelegateProgressRow | null> {
  const { data, error } = await supabase
    .from('zone_delegate_progress')
    .select('zone_id, zone_name, zone_id_code, target, registered, remaining, pct')
    .eq('zone_id', zoneId)
    .maybeSingle()
  if (error) throw error
  return data ?? null
}

/** The signed-in zone's own delegate target (the progress view only returns its own row). */
export async function fetchZoneDelegateTarget(): Promise<number | null> {
  const { data, error } = await supabase
    .from('zone_delegate_progress')
    .select('target')
    .maybeSingle()
  if (error) throw error
  return data?.target ?? null
}

/** HQ only (RLS): change a zone's delegate target. */
export async function updateZoneDelegateTarget(zoneId: string, target: number): Promise<void> {
  const { error } = await supabase
    .from('zone_delegate_targets')
    .update({ target, updated_at: new Date().toISOString() })
    .eq('zone_id', zoneId)
  if (error) throw error
}
