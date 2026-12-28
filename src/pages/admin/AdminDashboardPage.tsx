import { useQuery } from '@tanstack/react-query'
import { CalendarDays } from 'lucide-react'
import { useMemo } from 'react'

import { PageContainer } from '@/components/shared/PageContainer'
import { fetchZoneAllocations } from '@/features/allocations/api'
import { fetchHqActivity, fetchHqDaily, fetchHqSummary } from '@/features/dashboard/hq/hqApi'
import { HqStatCards } from '@/features/dashboard/hq/HqStatCards'
import { DesignationBreakdown, PaymentOverview, RecentActivity } from '@/features/dashboard/hq/InsightPanels'
import { TopZonesPanel } from '@/features/dashboard/hq/TopZonesPanel'
import { TrendChart } from '@/features/dashboard/hq/TrendChart'
import { ZoneAllocationPanel } from '@/features/dashboard/hq/ZoneAllocationPanel'
import { useAuth } from '@/lib/auth-context'
import { supabase } from '@/lib/supabase'
import { fetchZoneAnalytics } from '@/features/zones/api'

const formatDay = (date: Date, withYear = false) =>
  date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(withYear ? { year: 'numeric' } : {}) })

export default function AdminDashboardPage() {
  const { profile } = useAuth()

  // Key stays under 'admin-dashboard' so the existing realtime hook refreshes it.
  const summary = useQuery({ queryKey: ['admin-dashboard'], queryFn: fetchHqSummary })
  const daily = useQuery({ queryKey: ['hq-dashboard', 'daily'], queryFn: () => fetchHqDaily(90), staleTime: 60_000 })
  const activity = useQuery({
    queryKey: ['hq-dashboard', 'activity'],
    queryFn: fetchHqActivity,
    staleTime: 30_000,
    refetchInterval: 60_000,
  })
  const allocations = useQuery({ queryKey: ['zone-allocations'], queryFn: fetchZoneAllocations, staleTime: 0, refetchInterval: 30_000, refetchOnWindowFocus: true })
  const espeesTotal = useQuery({
    queryKey: ['espees-total-confirmed'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('payment_submissions')
        .select('amount_received')
        .eq('status', 'confirmed')
      if (error) throw error
      return (data ?? []).reduce((sum, row) => sum + Number(row.amount_received), 0)
    },
    staleTime: 0,
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  })
  const analytics = useQuery({ queryKey: ['zone-analytics'], queryFn: fetchZoneAnalytics })

  const espeesPaid = espeesTotal.data ?? (allocations.data ? allocations.data.reduce((sum, zone) => sum + Number(zone.confirmed_amount), 0) : undefined)

  const range = useMemo(() => {
    const end = new Date()
    const start = new Date()
    start.setDate(end.getDate() - 30)
    return `${formatDay(start)} – ${formatDay(end, true)}`
  }, [])

  const name = profile?.display_name?.trim() || 'Administrator'

  return (
    <PageContainer className="grid max-w-[88rem] grid-cols-[minmax(0,1fr)] gap-5 py-6 sm:py-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Welcome, {name}!</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">
            Here’s an overview of the ITYPLC 2027 registration and payment activities.
          </p>
        </div>
        <p
          className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-4 py-2 text-sm font-medium"
          title="The last 30 days"
        >
          <CalendarDays aria-hidden className="size-4 text-primary" />
          <span className="sr-only">Period: </span>
          {range}
        </p>
      </header>

      {summary.isError ? (
        <p role="alert" className="text-destructive">
          Dashboard statistics could not be loaded.{' '}
          <button type="button" className="font-semibold underline" onClick={() => void summary.refetch()}>
            Try again
          </button>
        </p>
      ) : null}

      <HqStatCards summary={summary.data} espeesPaid={espeesPaid} />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <TrendChart days={daily.data} loading={daily.isPending} failed={daily.isError} />
        <TopZonesPanel zones={analytics.data} loading={analytics.isPending} failed={analytics.isError} />
      </div>

      {/* items-start: each card ends where its own content ends, so the two donut cards don't stretch to match Recent Activity. */}
      <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1fr)]">
        <DesignationBreakdown summary={summary.data} loading={summary.isPending} failed={summary.isError} />
        <PaymentOverview summary={summary.data} loading={summary.isPending} failed={summary.isError} />
        <RecentActivity items={activity.data} loading={activity.isPending} failed={activity.isError} />
      </div>

      <ZoneAllocationPanel rows={allocations.data} loading={allocations.isPending} failed={allocations.isError} />
    </PageContainer>
  )
}