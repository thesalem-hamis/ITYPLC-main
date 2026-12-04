import { supabase } from '@/lib/supabase'
import type { Json } from '@/types/database'
import type { ExistingParticipant, ImportRow } from './validate'

const PAGE = 1000

// Everyone already in the staff member's zone (Row Level Security scopes this), paged past the 1000-row API limit.
// HQ administrators pass an explicit zoneId so duplicate checks stay inside the chosen zone.
export async function fetchZoneParticipantNames(zoneId?: string | null): Promise<ExistingParticipant[]> {
  const all: ExistingParticipant[] = []
  for (let from = 0; ; from += PAGE) {
    let query = supabase
      .from('registrations')
      .select('first_name, surname, payment_status, registration_source')
      .order('id')
    if (zoneId) query = query.eq('zone_id', zoneId)
    const { data, error } = await query.range(from, from + PAGE - 1)
    if (error) throw error
    all.push(...data)
    if (data.length < PAGE) return all
  }
}

export interface ImportRequest {
  fileName: string
  rows: ImportRow[]
  rowsInFile: number
  rowsRejected: number
  rowsSkipped: number
}

// The database function takes the zone from the signed-in account; no zone is sent from here.
// HQ administrators pass an explicit zoneId, which the 6-argument overload validates.
export async function importRegistrations(request: ImportRequest, zoneId?: string | null): Promise<{ batchId: string; imported: number }> {
  const { data, error } = await supabase.rpc('import_registrations', {
    p_file_name: request.fileName,
    p_rows: request.rows as unknown as Json,
    p_rows_in_file: request.rowsInFile,
    p_rows_rejected: request.rowsRejected,
    p_rows_skipped: request.rowsSkipped,
    p_zone_id: zoneId ?? null,
  })
  if (error) throw error
  const result = data[0]
  if (!result) throw new Error('no-result')
  return { batchId: result.batch_id, imported: result.rows_imported }
}