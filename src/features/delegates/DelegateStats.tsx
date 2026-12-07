import { useQuery } from '@tanstack/react-query'
import { CircleCheck, CircleX, Users, type LucideIcon } from 'lucide-react'

import { Skeleton } from '@/components/ui/skeleton'
import { NAVY } from '@/features/auth/authStyles'
import { COUNTS_QUERY_KEY, fetchRegistrationCounts } from '@/features/dashboard/api'
import { cn } from '@/lib/utils'

function Stat({ label, value, note, icon: Icon, iconClass }: { label: string; value: number; note: string; icon: LucideIcon; iconClass: string }) {
  return (
    <div className="flex items-center gap-4 bg-card p-4">
      <span className={cn('grid size-11 shrink-0 place-items-center rounded-full bg-muted/70', iconClass)}>
        <Icon size={20} strokeWidth={1.8} aria-hidden />
      </span>
      <dl className="min-w-0">
        <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
        <dd className="font-display text-2xl font-bold tabular-nums" style={{ color: NAVY }}>
          {value.toLocaleString()}
        </dd>
        <dd className="text-xs text-muted-foreground">{note}</dd>
      </dl>
    </div>
  )
}

export function DelegateStats() {
  const counts = useQuery({ queryKey: COUNTS_QUERY_KEY, queryFn: fetchRegistrationCounts })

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
    <div className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-3">
      <Stat label="Total Delegates" value={total} note="Registered in your zone" icon={Users} iconClass="text-primary" />
      <Stat label="Paid" value={paid} note={share(paid)} icon={CircleCheck} iconClass="text-emerald-600" />
      <Stat label="Unpaid" value={unpaid} note={share(unpaid)} icon={CircleX} iconClass="text-rose-600" />
    </div>
  )
}
