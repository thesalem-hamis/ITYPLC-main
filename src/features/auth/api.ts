import { supabase } from '@/lib/supabase'
import type { OwnProfile } from './authContext'

export async function signInWithPassword(email: string, password: string): Promise<void> {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw error
}

export async function requestPasswordReset(email: string): Promise<void> {
  // Result is deliberately ignored by the UI so the form never reveals which emails have accounts.
  await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/auth/set-password` })
}

export async function setPassword(password: string): Promise<void> {
  const { error } = await supabase.auth.updateUser({ password })
  if (error) throw error
}

// RLS lets a user read only their own profile (HQ can read all), so this can never leak another user's role.
export async function fetchOwnProfile(userId: string): Promise<OwnProfile | null> {
  const { data, error } = await supabase.from('profiles').select('id, full_name, role, zone_id').eq('id', userId).maybeSingle()
  if (error) throw error
  return data
}

export async function fetchZoneName(zoneId: number): Promise<string | null> {
  const { data, error } = await supabase.from('zones').select('name').eq('id', zoneId).maybeSingle()
  if (error) throw error
  return data?.name ?? null
}
