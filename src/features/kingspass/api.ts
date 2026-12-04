import { supabase } from '@/lib/supabase'

/** HQ: move delegates between pending and success. Never auto-marks success. */
export async function setKingspassStatus(
  actorId: string,
  registrationIds: string[],
  status: 'pending' | 'success',
  note?: string,
): Promise<number> {
  const { data, error } = await supabase.rpc('set_kingspass_status', {
    p_actor_id: actorId,
    p_registration_ids: registrationIds,
    p_status: status,
    p_note: note ?? null,
  })
  if (error) throw error
  return (data as number) ?? 0
}