// import { supabase } from '@/lib/supabase'

// /** HQ: move delegates between pending and success. Never auto-marks success. */
// export async function setKingspassStatus(
//   actorId: string,
//   registrationIds: string[],
//   status: 'pending' | 'success',
//   note?: string,
// ): Promise<number> {
//   const { data, error } = await supabase.rpc('set_kingspass_status', {
//     p_actor_id: actorId,
//     p_registration_ids: registrationIds,
//     p_status: status,
//     p_note: note ?? null,
//   })
//   if (error) throw error
//   return (data as number) ?? 0
// }

import type { ParticipantRow } from '@/features/participants/api'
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

// ---------------------------------------------------------------------------
// Kings Pass API (not connected yet)
// ---------------------------------------------------------------------------

/** Set to true once callKingsPassApi() is implemented. */
export const KINGSPASS_API_CONNECTED = false

export interface ApiResult {
  ok: boolean
  error?: string
}

/**
 * The only place that talks to the Kings Pass API.
 * Keep the API key on the server, e.g. in an edge function:
 *   const { data, error } = await supabase.functions.invoke('kings-pass-issue', { body: payload })
 * Return { ok: false, error } when the API rejects a delegate. Throw only if the request never got through.
 */
async function callKingsPassApi(payload: ReturnType<typeof toPayload>): Promise<ApiResult> {
  void payload // TODO: map to the real request and response
  throw new Error('The Kings Pass API is not connected yet. Nothing was issued.')
}

const toPayload = (d: ParticipantRow) => ({
  registrationId: d.id,
  firstName: d.first_name,
  lastName: d.surname,
  email: d.email,
  phone: d.phone,
  kingschatUsername: d.kingschat_username,
  designation: d.designation,
  zone: d.zone_name,
})

/** Issues one delegate at a time and logs each answer, so one rejection does not stop the batch. */
export async function issueKingsPasses(actorId: string, delegates: ParticipantRow[]) {
  const batchId = crypto.randomUUID()
  let issued = 0
  for (const delegate of delegates) {
    const result = await callKingsPassApi(toPayload(delegate))
    const { error } = await supabase.from('kingspass_issuances').insert({
      registration_id: delegate.id,
      batch_id: batchId,
      success: result.ok,
      error_message: result.ok ? null : (result.error ?? 'The API gave no reason.'),
    })
    if (result.ok) {
      await setKingspassStatus(actorId, [delegate.id], 'success', 'Issued through the Kings Pass API.')
      issued += 1
    }
    if (error) throw error
  }
  return { issued, failed: delegates.length - issued }
}

export async function fetchIssuances() {
  const { data, error } = await supabase
    .from('kingspass_issuances')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(1000)
  if (error) throw error
  return data
}

export async function updateDelegateContact(
  id: string,
  v: { first_name: string; surname: string; email: string; phone: string; kingschat_username: string },
) {
  const { error } = await supabase.rpc('hq_update_delegate_contact', {
    p_registration_id: id,
    p_first_name: v.first_name,
    p_surname: v.surname,
    p_email: v.email,
    p_phone: v.phone,
    p_kingschat_username: v.kingschat_username,
  })
  if (error) throw error
}
