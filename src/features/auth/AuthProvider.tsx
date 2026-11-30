import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { Session } from '@supabase/supabase-js'
import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
import { fetchOwnProfile } from './api'
import { AuthContext, type AuthContextValue } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [initialising, setInitialising] = useState(true)

  useEffect(() => {
    // Only store state here: calling other Supabase methods inside this callback can deadlock.
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, next) => {
      setSession(next)
      setInitialising(false)
      if (event === 'SIGNED_OUT') queryClient.clear()
    })
    return () => subscription.unsubscribe()
  }, [queryClient])

  const userId = session?.user.id
  const profile = useQuery({
    queryKey: ['profile', userId],
    queryFn: () => fetchOwnProfile(userId as string),
    enabled: Boolean(userId),
    staleTime: 5 * 60_000,
  })

  const value = useMemo<AuthContextValue>(() => {
    const actions = {
      signOut: async () => {
        await supabase.auth.signOut()
      },
      retryProfile: () => void profile.refetch(),
    }
    if (initialising) return { status: 'loading', session: null, profile: null, ...actions }
    if (!session) return { status: 'signed-out', session: null, profile: null, ...actions }
    if (profile.isPending) return { status: 'loading', session: null, profile: null, ...actions }
    if (profile.isError) return { status: 'error', session, profile: null, ...actions }
    if (!profile.data) return { status: 'no-access', session, profile: null, ...actions }
    return { status: 'ready', session, profile: profile.data, ...actions }
  }, [initialising, session, profile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
