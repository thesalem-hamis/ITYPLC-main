import { supabase } from '@/lib/supabase'

import type { ParticipantFilters, ParticipantRow } from './api'

/** Everything the HQ delegates list can filter on. Extends the zone filters with age range and dates. */
export interface DelegateFilters extends ParticipantFilters {
  /** One of AGE_RANGES, or 'all' */
  age: string
  /** Registered on or after this day (YYYY-MM-DD), or '' */
  from: string
  /** Registered on or before this day (YYYY-MM-DD), or '' */
  to: string
  pageSize: number
}

const SELECT_COLUMNS =
  'id, first_name, surname, kingschat_username, designation, title, age_group, registration_source, registration_status, payment_status, kingspass_status, kingspass_exported_at, created_at, email, phone, country, zone_id, zone_name, qr_status, tools_pass_status'

// Strip characters that have meaning in PostgREST filter syntax or LIKE patterns.
const cleanToken = (token: string) => token.replace(/[%,()*\\_:"']/g, '')

const base = () => supabase.from('participant_directory').select(SELECT_COLUMNS, { count: 'exact' })

function applyFilters(query: ReturnType<typeof base>, filters: DelegateFilters) {
  let next = query
  if (filters.payment !== 'all') next = next.eq('payment_status', filters.payment)
  if (filters.source !== 'all') next = next.eq('registration_source', filters.source)
  if (filters.status !== 'all') next = next.eq('registration_status', filters.status)
  if (filters.qr !== 'all') next = next.eq('qr_status', filters.qr)
  if (filters.toolsPass !== 'all') next = next.eq('tools_pass_status', filters.toolsPass)
  if (filters.kingspass !== 'all') next = next.eq('kingspass_status', filters.kingspass)
  if (filters.zone && filters.zone !== 'all') next = next.eq('zone_id', filters.zone)
  if (filters.designation && filters.designation !== 'all') next = next.eq('designation', filters.designation)
  if (filters.age && filters.age !== 'all') next = next.eq('age_group', filters.age)

  if (filters.from) next = next.gte('created_at', new Date(`${filters.from}T00:00:00`).toISOString())
  if (filters.to) {
    const end = new Date(`${filters.to}T00:00:00`)
    end.setDate(end.getDate() + 1)
    next = next.lt('created_at', end.toISOString())
  }

  // Every word must match at least one relevant delegate detail.
  for (const token of filters.search.split(/\s+/).map(cleanToken).filter(Boolean)) {
    next = next.or(`first_name.ilike.%${token}%,surname.ilike.%${token}%,kingschat_username.ilike.%${token}%,email.ilike.%${token}%,phone.ilike.%${token}%,country.ilike.%${token}%,zone_name.ilike.%${token}%`)
  }

  if (filters.sort === 'name') return next.order('surname').order('first_name').order('id')
  return next.order('created_at', { ascending: filters.sort === 'oldest' }).order('id')
}

export async function fetchDelegates(filters: DelegateFilters): Promise<{ rows: ParticipantRow[]; total: number }> {
  const from = filters.page * filters.pageSize
  const { data, error, count } = await applyFilters(base(), filters).range(from, from + filters.pageSize - 1)
  if (error) throw error
  return { rows: data, total: count ?? 0 }
}

/** Every delegate matching the filters, for export. Capped so a runaway export cannot freeze the tab. */
export async function fetchAllDelegates(filters: DelegateFilters, limit = 20_000): Promise<ParticipantRow[]> {
  const rows: ParticipantRow[] = []
  for (let from = 0; from < limit; from += 1000) {
    const { data, error } = await applyFilters(base(), filters).range(from, from + 999)
    if (error) throw error
    rows.push(...data)
    if (data.length < 1000) break
  }
  return rows
}

/** Of these delegates, which are in a payment submission that is still waiting for HQ review? */
export async function fetchPendingVerification(registrationIds: string[]): Promise<Set<string>> {
  if (registrationIds.length === 0) return new Set()
  const members = await supabase.from('payment_submission_participants').select('registration_id, submission_id').eq('is_active', true).in('registration_id', registrationIds)
  if (members.error) throw members.error
  const submissionIds = [...new Set(members.data.map((row) => row.submission_id))]
  if (submissionIds.length === 0) return new Set()
  const pending = await supabase.from('payment_submissions').select('id').eq('status', 'pending').in('id', submissionIds)
  if (pending.error) throw pending.error
  const pendingIds = new Set(pending.data.map((row) => row.id))
  return new Set(members.data.filter((row) => pendingIds.has(row.submission_id)).map((row) => row.registration_id))
}

/** Registered delegates whose KingsPass export has succeeded. */
export async function fetchKingspassCount(): Promise<number> {
  const { count, error } = await supabase
    .from('participant_directory')
    .select('id', { count: 'exact', head: true })
    .eq('registration_status', 'registered')
    .eq('kingspass_status', 'success')
  if (error) throw error
  return count ?? 0
}


