import { supabase } from '@/lib/supabase'
import type { PaymentStatus } from '@/types/domain'

// The database audits every change (who, when, from, to). Row Level Security limits zone staff to
// their own zone, so an id from another zone simply updates nothing, which we report as an error.
export async function setPaymentStatus(id: string, status: PaymentStatus): Promise<void> {
  const { data, error } = await supabase.from('registrations').update({ payment_status: status }).eq('id', id).select('id')
  if (error) throw error
  if (data.length === 0) throw new Error('not-updated')
}
