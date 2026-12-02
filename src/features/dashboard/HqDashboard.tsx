import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { BarList } from '@/components/shared/BarList'
import { GlassCard } from '@/components/shared/GlassCard'
import { ProgressBar } from '@/components/shared/ProgressBar'
import { StatCards } from '@/components/shared/StatCards'
import { ZoneTable } from '@/features/zones/ZonesTable'
import { HQ_STATS_KEY, fetchHqStats } from './hqApi'

export function HqDashboard() {
  const stats = useQuery({ queryKey: HQ_STATS_KEY, queryFn: fetchHqStats })

  if (stats.isPending) return <p role="status" className="text-muted-foreground">Loading the dashboard…</p>
  if (stats.isError) {
    return (
      <p role="alert" className="text-destructive">
        The dashboard could not be loaded.{' '}
        <button type="button" className="font-semibold underline underline-offset-4" onClick={() => void stats.refetch()}>
          Try again
        </button>
      </p>
    )
  }

  const data = stats.data
  const paidPercent = data.total > 0 ? Math.round((data.paid / data.total) * 100) : 0

  return (
    <div className="grid gap-8">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Live figures from every zone’s registrations.</p>
        <button
          type="button"
          onClick={() => void stats.refetch()}
          disabled={stats.isFetching}
          className="rounded-full border border-border bg-white/60 px-4 py-2 text-sm font-semibold hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
        >
          {stats.isFetching ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>

      <StatCards
        cards={[
          { label: 'Total registrations', value: String(data.total), note: 'Paid and unpaid together' },
          { label: 'Paid', value: String(data.paid), note: 'Confirmed by zone staff' },
          { label: 'Unpaid', value: String(data.unpaid), note: 'Not yet confirmed' },
          { label: 'Registered online', value: String(data.online), note: 'Through the public form' },
          { label: 'Uploaded in bulk', value: String(data.bulk), note: 'From zone CSV files' },
        ]}
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <GlassCard>
          <h2 className="text-lg font-bold">Payment progress</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {data.paid} of {data.total} registered participants confirmed paid ({paidPercent}%). Paid status in zone uploads is each zone’s own confirmation.
          </p>
          <div className="mt-4">
            <ProgressBar value={data.paid} max={data.total} label="Participants confirmed paid" />
          </div>
        </GlassCard>
        <GlassCard>
          <h2 className="text-lg font-bold">Registration sources</h2>
          <div className="mt-4">
            <BarList
              items={[
                { label: 'Online form', value: data.online },
                { label: 'Zone bulk upload', value: data.bulk },
              ]}
            />
          </div>
        </GlassCard>
        <GlassCard>
          <h2 className="text-lg font-bold">Age ranges</h2>
          <div className="mt-4">
            <BarList items={data.age_ranges.map((item) => ({ label: item.label, value: item.count }))} />
          </div>
        </GlassCard>
        <GlassCard>
          <h2 className="text-lg font-bold">Designations</h2>
          <div className="mt-4">
            <BarList items={data.designations.map((item) => ({ label: item.label, value: item.count }))} />
          </div>
        </GlassCard>
      </div>

      <section aria-labelledby="top-zones" className="grid gap-4">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="top-zones" className="text-xl font-bold">
            Top zones
          </h2>
          <Link to={paths.admin.zones} className="text-sm font-semibold text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">
            See all {data.zones.length} zones
          </Link>
        </div>
        <ZoneTable zones={data.zones} limit={10} />
      </section>
    </div>
  )
}
