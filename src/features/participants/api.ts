import { supabase } from '@/lib/supabase'
import type { Registration } from '@/types/domain'

export const PAGE_SIZE = 25

export type ParticipantRow = Pick<
  Registration,
  'id' | 'first_name' | 'surname' | 'kingschat_username' | 'designation' | 'title' | 'age_group' | 'registration_source' | 'payment_status' | 'created_at'
>

export interface ParticipantFilters {
  search: string
  payment: 'all' | 'paid' | 'unpaid'
  source: 'all' | 'public' | 'zone_bulk_upload'
  page: number
}

// Strip characters that have meaning in PostgREST filter syntax or LIKE patterns.
const cleanToken = (token: string) => token.replace(/[%,()*\\_:"']/g, '')

export async function fetchParticipants(filters: ParticipantFilters): Promise<{ rows: ParticipantRow[]; total: number }> {
  let query = supabase
    .from('registrations')
    .select('id, first_name, surname, kingschat_username, designation, title, age_group, registration_source, payment_status, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .order('id')

  if (filters.payment !== 'all') query = query.eq('payment_status', filters.payment)
  if (filters.source !== 'all') query = query.eq('registration_source', filters.source)

  // Every word must match the name, surname or KingsChat username.
  for (const token of filters.search.split(/\s+/).map(cleanToken).filter(Boolean)) {
    query = query.or(`first_name.ilike.%${token}%,surname.ilike.%${token}%,kingschat_username.ilike.%${token}%`)
  }

  const from = filters.page * PAGE_SIZE
  const { data, error, count } = await query.range(from, from + PAGE_SIZE - 1)
  if (error) throw error
  return { rows: data, total: count ?? 0 }
}
