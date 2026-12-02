import { z } from 'zod'
import { supabase } from '@/lib/supabase'

export const HQ_STATS_KEY = ['hq-stats'] as const

const count = z.number().int().nonnegative()
const labelled = z.object({ label: z.string(), count })
const statsSchema = z.object({
  total: count,
  paid: count,
  unpaid: count,
  online: count,
  bulk: count,
  age_ranges: z.array(labelled),
  designations: z.array(labelled),
  zones: z.array(z.object({ id: z.number().int(), name: z.string(), total: count, paid: count, unpaid: count })),
})

export type HqStats = z.infer<typeof statsSchema>
export type ZoneStats = HqStats['zones'][number]

// Every number comes from one database function over the real registrations table.
export async function fetchHqStats(): Promise<HqStats> {
  const { data, error } = await supabase.rpc('hq_dashboard_stats')
  if (error) throw error
  return statsSchema.parse(data)
}
