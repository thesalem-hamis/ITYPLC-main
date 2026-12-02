import { supabase } from '@/lib/supabase'
import type { AuditLog, Registration } from '@/types/domain'

export const PAGE_SIZE = 25

export type ParticipantRow = Pick<
  Registration,
  'id' | 'zone_id' | 'first_name' | 'surname' | 'kingschat_username' | 'designation' | 'title' | 'age_range' | 'source' | 'payment_status' | 'created_at'
>

export interface ParticipantFilters {
  search: string
  payment: 'all' | 'paid' | 'unpaid'
  source: 'all' | 'online' | 'bulk_upload'
  /** HQ only in practice: zone staff are already limited to their own zone by the database. */
  zoneId: number | null
  ageRange: 'all' | string
  designation: 'all' | string
  page: number
}

// Strip characters that have meaning in PostgREST filter syntax or LIKE patterns.
const cleanToken = (token: string) => token.replace(/[%,()*\\_:"']/g, '')

export async function fetchParticipants(filters: ParticipantFilters): Promise<{ rows: ParticipantRow[]; total: number }> {
  let query = supabase
    .from('registrations')
    .select('id, zone_id, first_name, surname, kingschat_username, designation, title, age_range, source, payment_status, created_at', { count: 'exact' })
    .order('created_at', { ascending: false })
    .order('id')

  if (filters.payment !== 'all') query = query.eq('payment_status', filters.payment)
  if (filters.source !== 'all') query = query.eq('source', filters.source)
  if (filters.zoneId !== null) query = query.eq('zone_id', filters.zoneId)
  if (filters.ageRange !== 'all') query = query.eq('age_range', filters.ageRange)
  if (filters.designation !== 'all') query = query.eq('designation', filters.designation)

  // Every word must match the name, surname or KingsChat username.
  for (const token of filters.search.split(/\s+/).map(cleanToken).filter(Boolean)) {
    query = query.or(`first_name.ilike.%${token}%,surname.ilike.%${token}%,kingschat_username.ilike.%${token}%`)
  }

  const from = filters.page * PAGE_SIZE
  const { data, error, count } = await query.range(from, from + PAGE_SIZE - 1)
  if (error) throw error
  return { rows: data, total: count ?? 0 }
}

export async function fetchParticipantDetail(id: string): Promise<Registration | null> {
  const { data, error } = await supabase.from('registrations').select('*').eq('id', id).maybeSingle()
  if (error) throw error
  return data
}

export type HistoryEntry = Pick<AuditLog, 'id' | 'created_at' | 'actor_id' | 'action' | 'metadata'>

// HQ can read the audit log; this is the full trail for one participant (creation, payment, edits).
export async function fetchParticipantHistory(id: string): Promise<HistoryEntry[]> {
  const { data, error } = await supabase
    .from('audit_logs')
    .select('id, created_at, actor_id, action, metadata')
    .eq('entity_type', 'registration')
    .eq('entity_id', id)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
  if (error) throw error
  return data
}

export interface ParticipantEdit {
  first_name: string
  surname: string
  kingschat_username: string
  designation: string
  title: string
  age_range: string
}

export async function updateParticipant(id: string, values: ParticipantEdit): Promise<void> {
  const { data, error } = await supabase.from('registrations').update(values).eq('id', id).select('id')
  if (error) throw error
  if (data.length === 0) throw new Error('not-updated')
}
