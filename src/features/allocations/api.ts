import { supabase } from '@/lib/supabase'

export type ZoneAllocation = {
  zone_id: string
  zone_name: string
  zone_id_code: string | null
  approved_spaces: number
  used_spaces: number
  remaining_spaces: number
  confirmed_amount: number
  confirmed_payments: number
}

export type AllocationStatus = 'exhausted' | 'approaching' | 'healthy' | 'unallocated'

/** Zones at or below this share of their approved allocation are "approaching". */
export const APPROACHING_THRESHOLD = 0.1

export function allocationStatus(zone: ZoneAllocation): AllocationStatus {
  if (zone.approved_spaces <= 0) return 'unallocated'
  if (zone.remaining_spaces <= 0) return 'exhausted'
  if (zone.remaining_spaces <= Math.ceil(zone.approved_spaces * APPROACHING_THRESHOLD)) return 'approaching'
  return 'healthy'
}

// The view is a security-invoker view: Row Level Security scopes rows to the
// caller (HQ sees every zone, a zone admin sees only their own).
export async function fetchZoneAllocations(): Promise<ZoneAllocation[]> {
  const { data, error } = await supabase
    .from('zone_allocation_overview')
    .select('zone_id, zone_name, zone_id_code, approved_spaces, used_spaces, remaining_spaces, confirmed_amount, confirmed_payments')
    .order('used_spaces', { ascending: false })
  if (error) throw error
  return data ?? []
}

export async function rejectZonePayment(actorId: string, paymentId: string, reason: string): Promise<void> {
  const { error } = await supabase.rpc('reject_zone_registration_payment', {
    p_actor_id: actorId,
    p_payment_id: paymentId,
    p_reason: reason,
  })
  if (error) throw error
}

export async function reverseRegistrationPayment(actorId: string, registrationId: string, reason: string): Promise<void> {
  const { error } = await supabase.rpc('reverse_registration_payment', {
    p_actor_id: actorId,
    p_registration_id: registrationId,
    p_reason: reason,
  })
  if (error) throw error
}

/** HQ: allocate registration spaces (Espees)) directly to a zone. */
export async function allocateZoneSpaces(
  actorId: string,
  zoneId: string,
  spaces: number,
  reference?: string,
): Promise<string> {
  const { data, error } = await supabase.rpc('allocate_zone_spaces', {
    p_actor_id: actorId,
    p_zone_id: zoneId,
    p_spaces: spaces,
    p_reference: reference?.trim() || null,
  })
  if (error) throw error
  return data as string
}