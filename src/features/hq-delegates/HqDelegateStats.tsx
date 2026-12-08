import { useQuery } from '@tanstack/react-query'
import { CircleCheck, CircleX, MapPinned, Users, type LucideIcon } from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { NAVY } from '@/features/auth/authStyles'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/utils'
import { ZONE_OPTIONS_KEY, fetchZoneOptions } from './hqFilters'

/**
 * Totals across every zone. The zone portal's counts also read a single zone's capacity row,
 * which fails for HQ (one row per zone), so HQ counts registrations directly.
 * The key starts with 'participants' so reversals and the refresh button update it too.
 */
const HQ_COUNTS_KEY = ['participants', 'hq-counts'] as const

async function fetchHqCounts() {
  const head = () => supabase.from('registrations').select('id', { count: 'exact', head: true }).eq('registration_status', 'registered')
  const [total, paid, unpaid] = await Promise.all([head(), head().eq('payment_status', 'paid'), head().eq('payment_status', 'unpaid')])
  for (const result of [total, paid, unpaid]) if (result.error) throw result.error
  return { total: total.count ?? 0, paid: paid.count ?? 0, unpaid: unpaid.count ?? 0 }
}

function Stat({ label, value, note, icon: Icon, iconClass }: { label: string; value: number; note: string; icon: LucideIcon; iconClass: string }) {
  return (
    <div className="flex items-center gap-3 bg-card p-3 sm:gap-4 sm:p-4">
      <span className={cn('grid size-10 shrink-0 place-items-center rounded-full bg-muted/70 sm:size-11', iconClass)}>
        <Icon size={20} strokeWidth={1.8} aria-hidden />
      </span>
      <dl className="min-w-0">
        <dt className="truncate text-xs font-medium text-muted-foreground sm:text-sm">{label}</dt>
        <dd className="font-display text-xl font-bold tabular-nums sm:text-2xl" style={{ color: NAVY }}>
          {value.toLocaleString()}
        </dd>
        <dd className="truncate text-xs text-muted-foreground">{note}</dd>
      </dl>
    </div>
  )
}

/** Two per row on phones. */
export function HqDelegateStats() {
  const counts = useQuery({ queryKey: HQ_COUNTS_KEY, queryFn: fetchHqCounts })
  const zones = useQuery({ queryKey: ZONE_OPTIONS_KEY, queryFn: fetchZoneOptions })

  if (counts.isPending) return <Skeleton className="h-24 rounded-2xl" />
  if (counts.isError)
    return (
      <p role="alert" className="text-sm text-destructive">
        The totals could not be loaded.
      </p>
    )

  const { total, paid, unpaid } = counts.data
  const share = (n: number) => `${total > 0 ? Math.round((n / total) * 100) : 0}% of registered`

  return (
    <div className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-border bg-border lg:grid-cols-4">
      <Stat label="Total Delegates" value={total} note="Across all zones" icon={Users} iconClass="text-primary" />
      <Stat label="Paid" value={paid} note={share(paid)} icon={CircleCheck} iconClass="text-emerald-600" />
      <Stat label="Unpaid" value={unpaid} note={share(unpaid)} icon={CircleX} iconClass="text-rose-600" />
      <Stat label="Zones" value={zones.data?.length ?? 0} note="Registered in the system" icon={MapPinned} iconClass="text-primary" />
    </div>
  )
}