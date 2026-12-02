import { supabase } from '@/lib/supabase'
import type { Registration } from '@/types/domain'

export const PAGE_SIZE = 25

export type ParticipantRow = Pick<
  Registration,
  'id' | 'first_name' | 'surname' | 'kingschat_username' | 'designation' | 'title' | 'age_group' | 'registration_source' | 'payment_status' | 'created_at' | 'email' | 'phone' | 'country' | 'registration_status'
>

export interface ParticipantFilters {
  search: string
  payment: 'all' | 'paid' | 'unpaid' | 'refunded'
  source: 'all' | 'public' | 'zone_ui' | 'zone_bulk_upload'
  status: 'all' | 'registered' | 'pending' | 'cancelled'
  sort: 'newest' | 'oldest' | 'name'
  page: number
}

// Strip characters that have meaning in PostgREST filter syntax or LIKE patterns.
const cleanToken = (token: string) => token.replace(/[%,()*\\_:"']/g, '')

export async function fetchParticipants(filters: ParticipantFilters): Promise<{ rows: ParticipantRow[]; total: number }> {
  let query = supabase
    .from('registrations')
    .select('id, first_name, surname, kingschat_username, designation, title, age_group, registration_source, payment_status, created_at, email, phone, country, registration_status', { count: 'exact' })

  if (filters.payment !== 'all') query = query.eq('payment_status', filters.payment)
  if (filters.source !== 'all') query = query.eq('registration_source', filters.source)
  if (filters.status !== 'all') query = query.eq('registration_status', filters.status)

  // Every word must match at least one relevant delegate detail.
  for (const token of filters.search.split(/\s+/).map(cleanToken).filter(Boolean)) {
    query = query.or(`first_name.ilike.%${token}%,surname.ilike.%${token}%,kingschat_username.ilike.%${token}%,email.ilike.%${token}%,phone.ilike.%${token}%,country.ilike.%${token}%`)
  }

  if (filters.sort === 'name') query = query.order('surname').order('first_name').order('id')
  else query = query.order('created_at', { ascending: filters.sort === 'oldest' }).order('id')

  const from = filters.page * PAGE_SIZE
  const { data, error, count } = await query.range(from, from + PAGE_SIZE - 1)
  if (error) throw error
  return { rows: data, total: count ?? 0 }
}
