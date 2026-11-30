import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Session } from '@supabase/supabase-js'

import { supabase } from '@/lib/supabase'
import { AuthContext, type AuthState } from '@/lib/auth-context'
import { fetchProfile } from '@/lib/profile'
import type { Profile } from '@/types/domain'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [recovery, setRecovery] = useState(false)

  useEffect(() => {
    let active = true

    const load = async (nextSession: Session | null) => {
      if (!active) return
      setSession(nextSession)
      if (nextSession?.user) {
        // Keep the guard in its loading state until the profile is known, otherwise
        // a fresh sign-in briefly looks like "signed in with no profile".
        setLoading(true)
        const nextProfile = await fetchProfile(nextSession.user.id)
        if (!active) return
        // A deactivated staff member is signed straight back out.
        if (nextProfile && !nextProfile.is_active) {
          await supabase.auth.signOut()
          if (!active) return
          setProfile(null)
          setSession(null)
          setLoading(false)
          return
        }
        setProfile(nextProfile)
      } else {
        setProfile(null)
      }
      if (!active) return
      setLoading(false)
    }

    // Initial session.
    void supabase.auth.getSession().then(({ data }) => load(data.session))

    // Subsequent changes (sign in / out / token refresh / password recovery).
    const { data: sub } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      void load(nextSession)
    })

    return () => {
      active = false
      sub.subscription.unsubscribe()
    }
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    // onAuthStateChange will populate session + profile.
  }, [])

  const signOut = useCallback(async () => {
    await supabase.auth.signOut()
    setProfile(null)
    setSession(null)
    setRecovery(false)
  }, [])

  const resetPassword = useCallback(async (email: string) => {
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/zone/login?reset=1`,
    })
    if (error) throw error
  }, [])

  const completePasswordReset = useCallback(async (password: string) => {
    const { error } = await supabase.auth.updateUser({ password })
    if (error) throw error
    setRecovery(false)
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      session,
      profile,
      loading,
      role: profile?.role ?? null,
      recovery,
      setRecovery,
      signIn,
      signOut,
      resetPassword,
      completePasswordReset,
    }),
    [session, profile, loading, recovery, signIn, signOut, resetPassword, completePasswordReset],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}