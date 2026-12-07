// import { supabase } from '@/lib/supabase'
// import type { Database } from '@/types/database'

// export const ZONES_QUERY_KEY = ['hq-zones'] as const

// type Zones = Database['public']['Tables']['zones']
// export type ZoneRow = Pick<
//   Zones['Row'],
//   'id' | 'name' | 'zone_id_code' | 'is_activated' | 'activated_at' | 'admin_email'
// >

// export interface ZoneStaff {
//   user_id: string
//   display_name: string | null
//   email: string
//   is_active: boolean
//   activated_at: string | null
//   invited_at: string | null
//   created_at: string
// }

// export interface ZoneHistoryEntry {
//   code_id: string
//   email: string
//   kind: string
//   display_name: string | null
//   created_at: string
//   expires_at: string
//   used_at: string | null
//   auth_user_id: string | null
// }

// export async function fetchZones(): Promise<ZoneRow[]> {
//   const { data, error } = await supabase
//     .from('zones')
//     .select('id, name, zone_id_code, is_activated, activated_at, admin_email')
//     .order('zone_id_code', { ascending: true })
//   if (error) throw error
//   return data
// }

// export type ZoneAnalytics = Database['public']['Views']['zone_analytics_overview']['Row']

// export async function fetchZoneAnalytics(): Promise<ZoneAnalytics[]> {
//   const { data, error } = await supabase
//     .from('zone_analytics_overview')
//     .select('zone_id, zone_name, zone_id_code, is_activated, total_registered, paid, unpaid, pending, cancelled, zone_managers, cell_leaders')
//     .order('total_registered', { ascending: false })
//   if (error) throw error
//   return data
// }

// export async function fetchZoneStaff(zoneId: string): Promise<ZoneStaff[]> {
//   const { data, error } = await supabase.rpc('get_zone_staff', { p_zone_id: zoneId })
//   if (error) throw error
//   return data
// }

// export async function fetchZoneHistory(zoneId: string): Promise<ZoneHistoryEntry[]> {
//   const { data, error } = await supabase.rpc('get_zone_activation_history', { p_zone_id: zoneId })
//   if (error) throw error
//   return data
// }

// export async function inviteZoneStaff(
//   zoneId: string,
//   email: string,
//   displayName: string,
// ): Promise<{ code: string; expiresAt: string }> {
//   const { data, error } = await supabase.functions.invoke('staff-invite', {
//     body: { zone_id: zoneId, email, display_name: displayName, expires_in_hours: 168 },
//   })
//   if (error) throw error
//   return data as { code: string; expiresAt: string }
// }

// export async function setZoneStaffActive(userId: string, isActive: boolean): Promise<void> {
//   const { error } = await supabase.functions.invoke('staff-set-active', {
//     body: { user_id: userId, is_active: isActive },
//   })
//   if (error) throw error
// }

// export async function updateZoneStaff(
//   actorId: string,
//   userId: string,
//   displayName: string,
//   email: string,
// ): Promise<void> {
//   const { error } = await supabase.rpc('update_zone_staff', {
//     p_actor_id: actorId,
//     p_user_id: userId,
//     p_display_name: displayName,
//     p_email: email,
//   })
//   if (error) throw error
// }

import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/database'

export const ZONES_QUERY_KEY = ['hq-zones'] as const

type Zones = Database['public']['Tables']['zones']
export type ZoneRow = Pick<
  Zones['Row'],
  'id' | 'name' | 'zone_id_code' | 'is_active' | 'is_activated' | 'activated_at' | 'admin_email'
>

export interface ZoneStaff {
  user_id: string
  display_name: string | null
  email: string
  is_active: boolean
  activated_at: string | null
  invited_at: string | null
  created_at: string
}

export interface ZoneHistoryEntry {
  code_id: string
  email: string
  kind: string
  display_name: string | null
  created_at: string
  expires_at: string
  used_at: string | null
  auth_user_id: string | null
}

export async function fetchZones(): Promise<ZoneRow[]> {
  const { data, error } = await supabase
    .from('zones')
    .select('id, name, zone_id_code, is_active, is_activated, activated_at, admin_email')
    .order('zone_id_code', { ascending: true })
  if (error) throw error
  return data
}

export type ZoneAnalytics = Database['public']['Views']['zone_analytics_overview']['Row']

export async function fetchZoneAnalytics(): Promise<ZoneAnalytics[]> {
  const { data, error } = await supabase
    .from('zone_analytics_overview')
    .select('zone_id, zone_name, zone_id_code, is_activated, total_registered, paid, unpaid, pending, cancelled, zone_managers, cell_leaders')
    .order('total_registered', { ascending: false })
  if (error) throw error
  return data
}

export async function fetchZoneStaff(zoneId: string): Promise<ZoneStaff[]> {
  const { data, error } = await supabase.rpc('get_zone_staff', { p_zone_id: zoneId })
  if (error) throw error
  return data
}

export async function fetchZoneHistory(zoneId: string): Promise<ZoneHistoryEntry[]> {
  const { data, error } = await supabase.rpc('get_zone_activation_history', { p_zone_id: zoneId })
  if (error) throw error
  return data
}

export async function inviteZoneStaff(
  zoneId: string,
  email: string,
  displayName: string,
): Promise<{ code: string; expiresAt: string }> {
  const { data, error } = await supabase.functions.invoke('staff-invite', {
    body: { zone_id: zoneId, email, display_name: displayName, expires_in_hours: 168 },
  })
  if (error) throw error
  return data as { code: string; expiresAt: string }
}

export async function setZoneStaffActive(userId: string, isActive: boolean): Promise<void> {
  const { error } = await supabase.functions.invoke('staff-set-active', {
    body: { user_id: userId, is_active: isActive },
  })
  if (error) throw error
}

export async function updateZoneStaff(
  actorId: string,
  userId: string,
  displayName: string,
  email: string,
): Promise<void> {
  const { error } = await supabase.rpc('update_zone_staff', {
    p_actor_id: actorId,
    p_user_id: userId,
    p_display_name: displayName,
    p_email: email,
  })
  if (error) throw error
}

export interface PerformancePoint {
  /** End of the bucket (inclusive) */
  date: Date
  registrations: number
  paid: number
  unpaid: number
}

/**
 * Cumulative registrations created from `from` up to each point in the range, split by payment status.
 * Uses head-only count queries on the existing registrations table (RLS lets HQ see every zone),
 * so nothing new is needed in the database. At most 7 points, 3 cheap counts each.
 */
export async function fetchZonePerformanceSeries(from: Date, to: Date): Promise<PerformancePoint[]> {
  const start = new Date(from)
  start.setHours(0, 0, 0, 0)
  const end = new Date(to)
  end.setHours(23, 59, 59, 999)
  const days = Math.max(Math.round((end.getTime() - start.getTime()) / 86_400_000), 1)
  const pointCount = Math.min(days + 1, 7)

  const points: Date[] = Array.from({ length: pointCount }, (_, i) => {
    const day = new Date(start)
    day.setDate(start.getDate() + Math.round((days * i) / (pointCount - 1 || 1)))
    day.setHours(23, 59, 59, 999)
    return day
  })
  points[points.length - 1] = end

  const count = async (until: Date, payment?: 'paid' | 'unpaid') => {
    let query = supabase
      .from('registrations')
      .select('id', { count: 'exact', head: true })
      .eq('registration_status', 'registered')
      .gte('created_at', start.toISOString())
      .lte('created_at', until.toISOString())
    if (payment) query = query.eq('payment_status', payment)
    const { count: total, error } = await query
    if (error) throw error
    return total ?? 0
  }

  return Promise.all(
    points.map(async (date) => {
      const [registrations, paid, unpaid] = await Promise.all([count(date), count(date, 'paid'), count(date, 'unpaid')])
      return { date, registrations, paid, unpaid }
    }),
  )
}
