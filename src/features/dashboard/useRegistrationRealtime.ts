import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { COUNTS_QUERY_KEY } from './api'
import { VOUCHER_QUERY_KEY } from '@/features/payments/useVoucher'
import { supabase } from '@/lib/supabase'

export function useRegistrationRealtime() {
  const queryClient = useQueryClient()

  useEffect(() => {
    // Any payment/voucher row change can move allocated, committed, consumed,
    // used or remaining balances on either side — refresh them all.
    const invalidatePaymentData = () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ['zone-allocations'] }),
        queryClient.invalidateQueries({ queryKey: VOUCHER_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ['zone-payment-submissions'] }),
        queryClient.invalidateQueries({ queryKey: ['zone-payment-participants'] }),
        queryClient.invalidateQueries({ queryKey: ['zone-registration-payments'] }),
        queryClient.invalidateQueries({ queryKey: ['issued-vouchers'] }),
        queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
      ])

    const registrationsChannel = supabase
      .channel('registration-dashboard-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'registrations' }, () => {
        void Promise.all([
          queryClient.invalidateQueries({ queryKey: ['participants'] }),
          invalidatePaymentData(),
          queryClient.invalidateQueries({ queryKey: ['kings-chat-notifications-delegates'] }),
          queryClient.invalidateQueries({ queryKey: ['kings-chat-notifications-records'] }),
        ])
      })
      .subscribe()

    const zonesChannel = supabase
      .channel('zone-dashboard-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'zones' }, () => {
        void Promise.all([
          queryClient.invalidateQueries({ queryKey: ['zones'] }),
          queryClient.invalidateQueries({ queryKey: ['zone-staff'] }),
        ])
      })
      .subscribe()

    const profilesChannel = supabase
      .channel('staff-profile-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'user_profiles' }, () => {
        void Promise.all([
          queryClient.invalidateQueries({ queryKey: ['zone-staff'] }),
          queryClient.invalidateQueries({ queryKey: ['zones'] }),
        ])
      })
      .subscribe()

    const allocationsChannel = supabase
      .channel('allocation-dashboard-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'registration_allocations' }, () => {
        void invalidatePaymentData()
      })
      .subscribe()

    const submissionsChannel = supabase
      .channel('payment-submission-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'payment_submissions' }, () => {
        void invalidatePaymentData()
      })
      .subscribe()

    const zonePaymentsChannel = supabase
      .channel('zone-payment-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'zone_registration_payments' }, () => {
        void invalidatePaymentData()
      })
      .subscribe()

    const capacityChannel = supabase
      .channel('zone-capacity-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'zone_registration_capacity' }, () => {
        void invalidatePaymentData()
      })
      .subscribe()

    const targetsChannel = supabase
      .channel('delegate-target-updates')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'zone_delegate_targets' }, () => {
        void Promise.all([
          queryClient.invalidateQueries({ queryKey: ['admin-dashboard'] }),
          queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
        ])
      })
      .subscribe()

    return () => {
      void supabase.removeChannel(registrationsChannel)
      void supabase.removeChannel(zonesChannel)
      void supabase.removeChannel(profilesChannel)
      void supabase.removeChannel(allocationsChannel)
      void supabase.removeChannel(submissionsChannel)
      void supabase.removeChannel(zonePaymentsChannel)
      void supabase.removeChannel(capacityChannel)
      void supabase.removeChannel(targetsChannel)
    }
  }, [queryClient])
}
