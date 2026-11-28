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
import type { Profile } from '@/types/domain'

async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase
    .from('user_profiles')
    .select('id, role, zone_id, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle()

  if (error) {
    console.error('[auth] Failed to load profile:', error.message)
    return null
  }
  return data
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true

    const load = async (nextSession: Session | null) => {
      if (!active) return
      setSession(nextSession)
      if (nextSession?.user) {
        const nextProfile = await fetchProfile(nextSession.user.id)
        if (!active) return
        setProfile(nextProfile)
      } else {
        setProfile(null)
      }
      if (!active) return
      setLoading(false)
    }

    // Initial session.
    void supabase.auth.getSession().then(({ data }) => load(data.session))

    // Subsequent changes (sign in / out / token refresh).
    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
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
  }, [])

  const value = useMemo<AuthState>(
    () => ({
      session,
      profile,
      loading,
      role: profile?.role ?? null,
      signIn,
      signOut,
    }),
    [session, profile, loading, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}