import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import type { AppRole, Profile } from '@/types/domain'

export type StaffMember = Pick<Profile, 'id' | 'full_name' | 'role' | 'zone_id' | 'created_at'>

export interface ProvisionInput {
  email: string
  fullName: string
  role: AppRole
  zoneId?: number
}

export class ProvisionError extends Error {
  readonly code: string
  constructor(code: string) {
    super(code)
    this.code = code
  }
}

// Calls the provision-staff Edge Function. The function re-checks that the caller is an HQ
// administrator in the database, so hiding this page from other roles is only a convenience.
export async function provisionStaff(input: ProvisionInput): Promise<void> {
  const { error } = await supabase.functions.invoke('provision-staff', { body: input })
  if (!error) return

  let code = 'failed'
  if (error instanceof FunctionsHttpError) {
    try {
      const body: unknown = await error.context.json()
      if (typeof body === 'object' && body !== null && 'error' in body && typeof body.error === 'string') code = body.error
    } catch {
      // keep the generic code
    }
  }
  throw new ProvisionError(code)
}

export function provisionErrorMessage(error: unknown): string {
  const code = error instanceof ProvisionError ? error.code : 'failed'
  switch (code) {
    case 'already_exists':
      return 'An account with that email address already exists.'
    case 'invalid_input':
      return 'Some details are not valid. Check them and try again.'
    case 'forbidden':
    case 'unauthorized':
      return 'You are not allowed to create accounts.'
    default:
      return 'The invitation could not be sent. Please try again.'
  }
}

export async function fetchStaff(): Promise<StaffMember[]> {
  const { data, error } = await supabase.from('profiles').select('id, full_name, role, zone_id, created_at').order('created_at', { ascending: false })
  if (error) throw error
  return data
}
