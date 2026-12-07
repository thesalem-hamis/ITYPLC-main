import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { COUNTS_QUERY_KEY } from './api'
import { supabase } from '@/lib/supabase'

export function useRegistrationRealtime() {
  const queryClient = useQueryClient()

  useEffect(() => {
    const registrationsChannel = supabase
      .channel('registration-dashboard-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'registrations' }, () => {
        void Promise.all([
          queryClient.invalidateQueries({ queryKey: ['participants'] }),
          queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
          queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
        ])
      })
      .subscribe()

    const zonesChannel = supabase
      .channel('zone-dashboard-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'zones' }, () => {
        void queryClient.invalidateQueries({ queryKey: ['zones'] })
      })
      .subscribe()

    const allocationsChannel = supabase
      .channel('allocation-dashboard-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'allocations' }, () => {
        void queryClient.invalidateQueries({ queryKey: ['zone-allocations'] })
      })
      .subscribe()

    const submissionsChannel = supabase
      .channel('payment-submission-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payment_submissions' }, () => {
        void Promise.all([
          queryClient.invalidateQueries({ queryKey: ['zone-payment-submissions'] }),
          queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
        ])
      })
      .subscribe()

    const capacityChannel = supabase
      .channel('zone-capacity-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'zone_registration_capacity' }, () => {
        void Promise.all([
          queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
          queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
        ])
      })
      .subscribe()

    return () => {
      void supabase.removeChannel(registrationsChannel)
      void supabase.removeChannel(zonesChannel)
      void supabase.removeChannel(allocationsChannel)
      void supabase.removeChannel(submissionsChannel)
      void supabase.removeChannel(capacityChannel)
    }
  }, [queryClient])
}
