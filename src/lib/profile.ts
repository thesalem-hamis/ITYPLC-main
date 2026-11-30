import { supabase } from '@/lib/supabase'
import type { Profile } from '@/types/domain'

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('id, role, zone_id, display_name, is_active, activated_at, invited_at, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    console.error('[auth] Failed to load profile:', error.message)
    return null
  }
  return data
}