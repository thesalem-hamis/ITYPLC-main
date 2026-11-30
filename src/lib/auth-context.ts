import { createContext, useContext } from 'react'
import type { Session } from '@supabase/supabase-js'

import type { AppRole, Profile } from '@/types/domain'

export interface AuthState {
  session: Session | null
  profile: Profile | null
  /** True until the initial session + profile lookup has finished. */
  loading: boolean
  role: AppRole | null
  /** True while Supabase is completing a password-recovery link. */
  recovery: boolean
  setRecovery: (value: boolean) => void
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
  resetPassword: (email: string) => Promise<void>
  completePasswordReset: (password: string) => Promise<void>
}

export const AuthContext = createContext<AuthState | undefined>(undefined)

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}