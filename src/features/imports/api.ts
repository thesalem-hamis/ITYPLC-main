
import { supabase } from '@/lib/supabase'
import type { Json } from '@/types/database'
import type { ExistingParticipant } from './validate'

const PAGE = 1000

export interface ImportCandidate {
  row_number: number
  first_name: string
  surname: string
  kingschat_username: string
  designation: string | null
  title: string
  age_range: string
  phone: string
  email: string
}

export interface IdentityConflict {
  row_number: number
  first_name: string | null
  surname: string | null
  conflicts: {
    field: string
    value: string | null
    reason: string
  }[]
}

export interface ImportRequest {
  fileName: string
  rows: ImportCandidate[]
  rowsInFile: number
  rowsRejected: number
  rowsSkipped: number
  overrideSelected: boolean
}

export interface ImportResult {
  batchId: string
  imported: number
  skipped: number
  identityConflicts: IdentityConflict[]
}

interface RpcError {
  message: string
}

interface RpcResponse {
  data: unknown
  error: RpcError | null
}

/**
 * Temporary compatibility wrapper for RPC functions
 * not yet included in the generated Supabase Database types.
 */
async function callImportRpc(
  functionName: string,
  args: Record<string, unknown>,
): Promise<RpcResponse> {
  const client = supabase as unknown as {
    rpc: (
      name: string,
      parameters: Record<string, unknown>,
    ) => Promise<RpcResponse>
  }

  return client.rpc(functionName, args)
}

export async function fetchZoneParticipantNames(
  zoneId?: string | null,
): Promise<ExistingParticipant[]> {
  const all: ExistingParticipant[] = []

  for (let from = 0; ; from += PAGE) {
    let query = supabase
      .from('registrations')
      .select('first_name, surname, payment_status, registration_source')
      .order('id')

    if (zoneId) {
      query = query.eq('zone_id', zoneId)
    }

    const { data, error } = await query.range(from, from + PAGE - 1)

    if (error) throw error

    all.push(...data)

    if (data.length < PAGE) return all
  }
}

export async function checkRegistrationImportIdentities(
  rows: ImportCandidate[],
  zoneId?: string | null,
): Promise<IdentityConflict[]> {
  const { data, error } = await callImportRpc(
    'check_registration_import_identities',
    {
      p_rows: rows as unknown as Json,
      p_zone_id: zoneId ?? null,
    },
  )

  if (error) {
    throw new Error(error.message)
  }

  if (!Array.isArray(data)) {
    throw new Error(
      'The identity check returned an unexpected response.',
    )
  }

  return data as unknown as IdentityConflict[]
}

export async function importRegistrations(
  request: ImportRequest,
  zoneId?: string | null,
): Promise<ImportResult> {
  const { data, error } = await callImportRpc(
    'import_registrations',
    {
      p_file_name: request.fileName,
      p_rows: request.rows as unknown as Json,
      p_rows_in_file: request.rowsInFile,
      p_rows_rejected: request.rowsRejected,
      p_rows_skipped: request.rowsSkipped,
      p_zone_id: zoneId ?? null,
      p_override: request.overrideSelected,
    },
  )

  if (error) {
    throw new Error(error.message)
  }

  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('The import did not return a result.')
  }

  const result = data[0] as {
    batch_id: string
    rows_imported: number
    rows_skipped: number
    identity_conflicts: IdentityConflict[]
  }

  return {
    batchId: result.batch_id,
    imported: result.rows_imported,
    skipped: result.rows_skipped,
    identityConflicts: result.identity_conflicts ?? [],
  }
}
