import type { Session } from '@supabase/supabase-js'
import { createContext } from 'react'
import type { AppRole, Profile } from '@/types/domain'

export type OwnProfile = Pick<Profile, 'id' | 'full_name' | 'role' | 'zone_id'>

export type AuthState =
  | { status: 'loading'; session: null; profile: null }
  | { status: 'signed-out'; session: null; profile: null }
  // Signed in with Supabase Auth but no staff profile: no access to anything private.
  | { status: 'no-access'; session: Session; profile: null }
  | { status: 'error'; session: Session; profile: null }
  | { status: 'ready'; session: Session; profile: OwnProfile }

export type AuthContextValue = AuthState & {
  signOut: () => Promise<void>
  retryProfile: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export type { AppRole }
