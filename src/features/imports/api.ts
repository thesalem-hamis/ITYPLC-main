import { supabase } from '@/lib/supabase'
import type { Json } from '@/types/database'
import type { ExistingParticipant, ImportRow } from './validate'

const PAGE = 1000

// Everyone already in the staff member's zone (Row Level Security scopes this), paged past the 1000-row API limit.
export async function fetchZoneParticipantNames(): Promise<ExistingParticipant[]> {
  const all: ExistingParticipant[] = []
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('registrations')
      .select('first_name, surname, payment_status, registration_source')
      .order('id')
      .range(from, from + PAGE - 1)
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
export async function importRegistrations(request: ImportRequest): Promise<{ batchId: string; imported: number }> {
  const { data, error } = await supabase.rpc('import_registrations', {
    p_file_name: request.fileName,
    p_rows: request.rows as unknown as Json,
    p_rows_in_file: request.rowsInFile,
    p_rows_rejected: request.rowsRejected,
    p_rows_skipped: request.rowsSkipped,
  })
  if (error) throw error
  const result = data[0]
  if (!result) throw new Error('no-result')
  return { batchId: result.batch_id, imported: result.rows_imported }
}