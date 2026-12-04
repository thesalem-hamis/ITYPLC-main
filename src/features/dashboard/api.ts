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
