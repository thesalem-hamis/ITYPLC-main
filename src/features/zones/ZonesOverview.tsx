import { useQuery } from '@tanstack/react-query'
import { HQ_STATS_KEY, fetchHqStats } from '@/features/dashboard/hqApi'
import { ZoneTable } from './ZonesTable'

interface ZonesOverviewProps {
  defaultSort?: 'rank' | 'unpaid' | 'name'
}

export function ZonesOverview({ defaultSort }: ZonesOverviewProps) {
  const stats = useQuery({ queryKey: HQ_STATS_KEY, queryFn: fetchHqStats })
  if (stats.isPending) return <p role="status" className="text-muted-foreground">Loading zones…</p>
  if (stats.isError) {
    return (
      <p role="alert" className="text-destructive">
        The zones could not be loaded.{' '}
        <button type="button" className="font-semibold underline underline-offset-4" onClick={() => void stats.refetch()}>
          Try again
        </button>
      </p>
    )
  }
  return <ZoneTable zones={stats.data.zones} defaultSort={defaultSort} />
}