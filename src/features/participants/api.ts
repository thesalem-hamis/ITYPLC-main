// import { supabase } from '@/lib/supabase'

// export const PAGE_SIZE = 25

// export type ParticipantRow = {
//   id: string
//   first_name: string
//   surname: string
//   kingschat_username: string | null
//   designation: string | null
//   title: string | null
//   age_group: string | null
//   registration_source: string
//   registration_status: string
//   payment_status: string
//   kingspass_status: string
//   kingspass_exported_at: string | null
//   created_at: string
//   email: string | null
//   phone: string | null
//   country: string | null
//   zone_id: string
//   zone_name: string
//   qr_status: string
//   tools_pass_status: string
// }

// export interface ParticipantFilters {
//   search: string
//   payment: 'all' | 'paid' | 'unpaid' | 'refunded'
//   source: 'all' | 'public' | 'zone_ui' | 'zone_bulk_upload'
//   status: 'all' | 'registered' | 'pending' | 'cancelled'
//   qr: 'all' | 'issued' | 'pending'
//   toolsPass: 'all' | 'pending' | 'approved' | 'activated' | 'failed'
//   kingspass: 'all' | 'not_exported' | 'pending' | 'success'
//   zone: string
//   designation: string
//   sort: 'newest' | 'oldest' | 'name'
//   page: number
// }

// const SELECT_COLUMNS =
//   'id, first_name, surname, kingschat_username, designation, title, age_group, registration_source, registration_status, payment_status, kingspass_status, kingspass_exported_at, created_at, email, phone, country, zone_id, zone_name, qr_status, tools_pass_status'

// // Strip characters that have meaning in PostgREST filter syntax or LIKE patterns.
// const cleanToken = (token: string) => token.replace(/[%,()*\\_:"']/g, '')

// // The directory view joins registrations with their zone, QR ticket and Tools
// // Pass record, so every status column comes from the database in one query.
// // Row Level Security on the underlying tables still scopes rows to the caller.
// export async function fetchParticipants(filters: ParticipantFilters): Promise<{ rows: ParticipantRow[]; total: number }> {
//   let query = supabase
//     .from('participant_directory')
//     .select(SELECT_COLUMNS, { count: 'exact' })

//   if (filters.payment !== 'all') query = query.eq('payment_status', filters.payment)
//   if (filters.source !== 'all') query = query.eq('registration_source', filters.source)
//   if (filters.status !== 'all') query = query.eq('registration_status', filters.status)
//   if (filters.qr !== 'all') query = query.eq('qr_status', filters.qr)
//   if (filters.toolsPass !== 'all') query = query.eq('tools_pass_status', filters.toolsPass)
//   if (filters.kingspass !== 'all') query = query.eq('kingspass_status', filters.kingspass)
//   if (filters.zone && filters.zone !== 'all') query = query.eq('zone_id', filters.zone)
//   if (filters.designation && filters.designation !== 'all') query = query.eq('designation', filters.designation)

//   // Every word must match at least one relevant delegate detail.
//   for (const token of filters.search.split(/\s+/).map(cleanToken).filter(Boolean)) {
//     query = query.or(`first_name.ilike.%${token}%,surname.ilike.%${token}%,kingschat_username.ilike.%${token}%,email.ilike.%${token}%,phone.ilike.%${token}%,country.ilike.%${token}%`)
//   }

//   if (filters.sort === 'name') query = query.order('surname').order('first_name').order('id')
//   else query = query.order('created_at', { ascending: filters.sort === 'oldest' }).order('id')

//   const from = filters.page * PAGE_SIZE
//   const { data, error, count } = await query.range(from, from + PAGE_SIZE - 1)
//   if (error) throw error
//   return { rows: data, total: count ?? 0 }
// }

import { supabase } from '@/lib/supabase'

export const PAGE_SIZE = 25

export type ParticipantRow = {
  id: string
  first_name: string
  surname: string
  kingschat_username: string | null
  designation: string | null
  title: string | null
  age_group: string | null
  registration_source: string
  registration_status: string
  payment_status: string
  kingspass_status: string
  kingspass_exported_at: string | null
  created_at: string
  email: string | null
  phone: string | null
  country: string | null
  zone_id: string
  zone_name: string
  qr_status: string
  tools_pass_status: string
}

export interface ParticipantFilters {
  search: string
  payment: 'all' | 'paid' | 'unpaid' | 'refunded'
  source: 'all' | 'public' | 'zone_ui' | 'zone_bulk_upload'
  status: 'all' | 'registered' | 'pending' | 'cancelled'
  qr: 'all' | 'issued' | 'pending'
  toolsPass: 'all' | 'pending' | 'approved' | 'activated' | 'failed'
  kingspass: 'all' | 'not_exported' | 'pending' | 'success'
  zone: string
  designation: string
  sort: 'newest' | 'oldest' | 'name'
  page: number
  /** Rows per page. Defaults to PAGE_SIZE. */
  pageSize?: number
  /** Inclusive lower bound on created_at (ISO date string). */
  dateFrom?: string | null
  /** Inclusive upper bound on created_at (ISO date string). */
  dateTo?: string | null
}

const SELECT_COLUMNS =
  'id, first_name, surname, kingschat_username, designation, title, age_group, registration_source, registration_status, payment_status, kingspass_status, kingspass_exported_at, created_at, email, phone, country, zone_id, zone_name, qr_status, tools_pass_status'

// Strip characters that have meaning in PostgREST filter syntax or LIKE patterns.
const cleanToken = (token: string) => token.replace(/[%,()*\\_:"']/g, '')

// The directory view joins registrations with their zone, QR ticket and Tools
// Pass record, so every status column comes from the database in one query.
// Row Level Security on the underlying tables still scopes rows to the caller.
export async function fetchParticipants(filters: ParticipantFilters): Promise<{ rows: ParticipantRow[]; total: number }> {
  let query = supabase
    .from('participant_directory')
    .select(SELECT_COLUMNS, { count: 'exact' })

  if (filters.payment !== 'all') query = query.eq('payment_status', filters.payment)
  if (filters.source !== 'all') query = query.eq('registration_source', filters.source)
  if (filters.status !== 'all') query = query.eq('registration_status', filters.status)
  if (filters.qr !== 'all') query = query.eq('qr_status', filters.qr)
  if (filters.toolsPass !== 'all') query = query.eq('tools_pass_status', filters.toolsPass)
  if (filters.kingspass !== 'all') query = query.eq('kingspass_status', filters.kingspass)
  if (filters.zone && filters.zone !== 'all') query = query.eq('zone_id', filters.zone)
  if (filters.designation && filters.designation !== 'all') query = query.eq('designation', filters.designation)

  if (filters.dateFrom) query = query.gte('created_at', filters.dateFrom)
  if (filters.dateTo) query = query.lte('created_at', filters.dateTo + 'T23:59:59.999Z')

  // Every word must match at least one relevant delegate detail.
  for (const token of filters.search.split(/\s+/).map(cleanToken).filter(Boolean)) {
    query = query.or(`first_name.ilike.%${token}%,surname.ilike.%${token}%,kingschat_username.ilike.%${token}%,email.ilike.%${token}%,phone.ilike.%${token}%,country.ilike.%${token}%`)
  }

  if (filters.sort === 'name') query = query.order('surname').order('first_name').order('id')
  else query = query.order('created_at', { ascending: filters.sort === 'oldest' }).order('id')

  const size = filters.pageSize ?? PAGE_SIZE
  const from = filters.page * size
  const { data, error, count } = await query.range(from, from + size - 1)
  if (error) throw error
  return { rows: data, total: count ?? 0 }
}