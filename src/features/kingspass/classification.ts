import type { SupabaseClient } from '@supabase/supabase-js'
import type { Database } from '@/types/database'

export type ColourScheme = string[]
export type TicketCategory = Database['public']['Tables']['kings_pass_classification_mapping']['Row']['ticket_category']
export type Classification = {
  ticketCategory: string | null
  ticketId: string | null
  colourScheme: ColourScheme
  isMapped: boolean
}

/**
 * Resolves a delegate's King's Pass ticket category and colour scheme
 * from their zone and designation using the configurable mapping table.
 *
 * Returns null fields when no mapping exists (admin must flag for review).
 */
export async function classifyDelegate(
  supabase: SupabaseClient<Database>,
  zoneId: string,
  designation: string,
): Promise<Classification> {
  const { data, error } = await supabase
    .from('kings_pass_classification_mapping')
    .select('ticket_category, ticket_id, colour_scheme')
    .eq('zone_id', zoneId)
    .eq('designation', designation)
    .eq('is_active', true)
    .maybeSingle()

  if (error || !data) {
    return { ticketCategory: null, ticketId: null, colourScheme: [], isMapped: false }
  }

  return {
    ticketCategory: data.ticket_category ?? null,
    ticketId: data.ticket_id ?? null,
    colourScheme: Array.isArray(data.colour_scheme) ? data.colour_scheme : [],
    isMapped: true,
  }
}

/**
 * Formats a colour scheme for display (e.g. "Green", "Red and Yellow").
 */
export function formatColourScheme(scheme: ColourScheme): string {
  if (scheme.length === 0) return 'Unassigned'
  if (scheme.length === 1) return scheme[0]
  const last = scheme[scheme.length - 1]
  return scheme.slice(0, -1).join(', ') + ' and ' + last
}

/**
 * The 18 King's Pass ticket categories with their canonical colour schemes.
 * This is the reference list from the organisers' screenshot.
 * ticket_id values must be populated from GET /api/public/tickets.
 */
export const KINGSPASS_TICKET_CATEGORIES: Array<{
  category: string
  colours: ColourScheme
}> = [
  { category: 'Zonal Manager', colours: ['Green'] },
  { category: 'Teens Church Pastor', colours: ['Green'] },
  { category: 'Teens Church Coordinator', colours: ['Green'] },
  { category: 'TeeVo Club President', colours: ['Blue'] },
  { category: 'Royalties Fellowship Leader', colours: ['Blue'] },
  { category: 'Cell Leader', colours: ['Blue'] },
  { category: 'Nominated Delegates & Others', colours: ['Purple'] },
  { category: 'Group Pastor', colours: ['Red', 'Yellow'] },
  { category: 'Youth Church Pastor', colours: ['Green', 'Pink'] },
  { category: 'Youth Church Coordinator', colours: ['Green', 'Pink'] },
  { category: 'Loveworld Graduate Network Coordinator/Leader', colours: ['Red', 'Yellow'] },
  { category: 'Inner City Missions for Youth Coordinator/Leader', colours: ['Red', 'Yellow'] },
  { category: 'International Delegate TeeVo Club President', colours: ['Blue', 'Yellow'] },
  { category: 'TeeVo Club Leader/Executive', colours: ['Blue', 'Yellow'] },
  { category: 'International Delegate TeeVo Club Leader/Executive', colours: ['Blue', 'Yellow'] },
  { category: 'International Delegate Royalties Fellowship Leader', colours: ['Blue', 'Yellow'] },
  { category: 'International Delegate Cell Leader', colours: ['Blue', 'Yellow'] },
  { category: 'International Delegate Nominee', colours: ['Purple', 'Pink'] },
]
