import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { COUNTS_QUERY_KEY } from './api'
import { supabase } from '@/lib/supabase'

export function useRegistrationRealtime() {
  const queryClient = useQueryClient()

  useEffect(() => {
    const channel = supabase
      .channel('registration-dashboard-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'registrations' }, () => {
        void Promise.all([
          queryClient.invalidateQueries({ queryKey: ['participants'] }),
          queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
          queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
        ])
      })
      .subscribe()

    return () => {
      void supabase.removeChannel(channel)
    }
  }, [queryClient])
}
