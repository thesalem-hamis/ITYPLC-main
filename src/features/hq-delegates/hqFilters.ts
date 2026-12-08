import { supabase } from '@/lib/supabase'
import type { ParticipantFilters } from '@/features/participants/api'
import type { Option } from '@/features/delegates/FilterSelect'
import { DESIGNATIONS } from '@/types/domain'

export type FilterKey = 'payment' | 'status' | 'designation' | 'zone' | 'source' | 'qr' | 'toolsPass' | 'kingspass'
export type Filters = Pick<ParticipantFilters, FilterKey>

export const noFilters: Filters = {
  payment: 'all',
  status: 'all',
  designation: 'all',
  zone: 'all',
  source: 'all',
  qr: 'all',
  toolsPass: 'all',
  kingspass: 'all',
}

const options = (all: string, ...pairs: [string, string][]): Option[] => [
  { value: 'all', label: all },
  ...pairs.map(([value, label]) => ({ value, label })),
]

/** Static option lists. The zone list comes from the database, so it is passed in separately. */
export const staticFilterOptions: Record<Exclude<FilterKey, 'zone'>, { name: string; options: Option[] }> = {
  payment: { name: 'Payment', options: options('All payments', ['paid', 'Paid'], ['unpaid', 'Unpaid'], ['refunded', 'Refunded']) },
  status: { name: 'Registration', options: options('All registrations', ['registered', 'Registered'], ['pending', 'Pending'], ['cancelled', 'Cancelled']) },
  designation: { name: 'Designation', options: options('All designations', ...DESIGNATIONS.map((d): [string, string] => [d, d])) },
  source: { name: 'Source', options: options('All sources', ['public', 'Registration link'], ['zone_ui', 'Website / UI'], ['zone_bulk_upload', 'Bulk upload']) },
  qr: { name: 'QR code', options: options('All QR codes', ['issued', 'QR issued'], ['pending', 'QR pending']) },
  toolsPass: { name: 'Activation', options: options('All activations', ['pending', 'Pending approval'], ['approved', 'Approved'], ['activated', 'Activated'], ['failed', 'Failed']) },
  kingspass: { name: 'KingsPass', options: options('All KingsPass', ['not_exported', 'Not exported'], ['pending', 'Exported'], ['success', 'Success']) },
}

export const mainFilters: FilterKey[] = ['payment', 'status', 'designation', 'zone']
export const moreFilters: FilterKey[] = ['source', 'qr', 'toolsPass', 'kingspass']

export const sortOptions: Option[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name', label: 'Surname' },
]

export const ZONE_OPTIONS_KEY = ['participant-zone-options'] as const

/** Same query the previous HQ delegates page used for its zone filter. */
export async function fetchZoneOptions() {
  const { data, error } = await supabase.from('zones').select('id, name').order('name')
  if (error) throw error
  return data
}
