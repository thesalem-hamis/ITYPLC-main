// import { useIsFetching, useQueryClient } from '@tanstack/react-query'
// import { RefreshCw } from 'lucide-react'

// import { PageContainer } from '@/components/shared/PageContainer'
// import { PINK } from '@/features/auth/authStyles'
// import { COUNTS_QUERY_KEY } from '@/features/dashboard/api'
// import { QuickActions } from '@/features/dashboard/QuickActions'
// import { ZoneSummary } from '@/features/dashboard/ZoneSummary'

// function RefreshButton() {
//   const queryClient = useQueryClient()
//   const isRefreshing = useIsFetching({ queryKey: COUNTS_QUERY_KEY }) > 0

//   return (
//     <button
//       type="button"
//       onClick={() => void queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY })}
//       disabled={isRefreshing}
//       aria-label="Refresh dashboard"
//       className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-border bg-white px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-70 sm:px-3.5"
//     >
//       <RefreshCw size={15} strokeWidth={1.9} aria-hidden className={isRefreshing ? 'animate-spin motion-reduce:animate-none' : ''} />
//       <span className="hidden sm:inline">{isRefreshing ? 'Refreshing' : 'Refresh'}</span>
//     </button>
//   )
// }

// export default function ZoneDashboardPage() {
//   return (
//     <PageContainer className="grid grid-cols-[minmax(0,1fr)] gap-6 py-5 sm:gap-8 sm:py-8">
//       <header>
//         <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1 text-xs font-semibold sm:text-sm" style={{ color: PINK }}>
//           <span aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: PINK }} />
//           Zone dashboard
//         </p>

//         <div className="flex items-center justify-between gap-4">
//           <h1 className="text-2xl leading-[1.1] font-bold text-balance sm:text-3xl">
//             Welcome, Esteemed <span style={{ color: PINK }}>Zonal Manager!</span>
//           </h1>
//           <RefreshButton />
//         </div>

//         <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground sm:mt-3">
//           This is your zone management dashboard for ITYPLC 2027. Here, you can monitor registrations, track payment statuses, manage delegates, and access all the tools you need to coordinate your zone effectively.
//         </p>
//       </header>

//       <ZoneSummary />

//       <section>
//         <h2 className="mb-2.5 font-display text-base font-bold sm:mb-3 sm:text-lg">Quick Actions</h2>
//         <QuickActions />
//       </section>
//     </PageContainer>
//   )
// }

import { useIsFetching, useQuery, useQueryClient } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'
import { useMemo, useState } from 'react'

import { PageContainer } from '@/components/shared/PageContainer'
import { Button } from '@/components/ui/button'
import { PINK } from '@/features/auth/authStyles'
import { COUNTS_QUERY_KEY } from '@/features/dashboard/api'
import { DesignationBreakdown } from '@/features/dashboard/DesignationBreakdown'
import { fetchRecentActivity, fetchRegistrationRows } from '@/features/dashboard/insights'
import { QuickActions } from '@/features/dashboard/QuickActions'
import { RecentActivity } from '@/features/dashboard/RecentActivity'
import { RegistrationTrends } from '@/features/dashboard/RegistrationTrends'
import { buildDesignations, buildTrend, type TrendRange } from '@/features/dashboard/stats'
import { ZoneSummary } from '@/features/dashboard/ZoneSummary'

function RefreshButton() {
  const queryClient = useQueryClient()
  const isRefreshing = useIsFetching({ queryKey: COUNTS_QUERY_KEY }) > 0

  return (
    <Button
      variant="outline"
      onClick={() => void queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY })}
      disabled={isRefreshing}
      aria-label="Refresh dashboard"
      className="shrink-0 rounded-full text-muted-foreground"
    >
      <RefreshCw aria-hidden className={isRefreshing ? 'animate-spin motion-reduce:animate-none' : ''} />
      <span className="hidden sm:inline">{isRefreshing ? 'Refreshing' : 'Refresh'}</span>
    </Button>
  )
}

export default function ZoneDashboardPage() {
  const [range, setRange] = useState<TrendRange>(7)
  // Nested under the counts key, so Refresh and live registration changes reload these too
  const rows = useQuery({ queryKey: [...COUNTS_QUERY_KEY, 'rows'], queryFn: fetchRegistrationRows })
  const activity = useQuery({ queryKey: [...COUNTS_QUERY_KEY, 'activity'], queryFn: () => fetchRecentActivity() })

  const trend = useMemo(() => buildTrend(rows.data ?? [], range), [rows.data, range])
  const designations = useMemo(() => buildDesignations(rows.data ?? []), [rows.data])

  return (
    <PageContainer className="grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-5 py-5 sm:py-7">
      <header>
        <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1 text-xs font-semibold" style={{ color: PINK }}>
          <span aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: PINK }} />
          Zone dashboard
        </p>
        <div className="flex items-start justify-between gap-4">
          <h1 className="text-2xl leading-[1.1] font-bold text-balance sm:text-3xl">
            Welcome, Esteemed <span style={{ color: PINK }}>Zonal Manager!</span>
          </h1>
          <RefreshButton />
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          This is your zone management dashboard for ITYPLC 2027. Here, you can monitor registrations, track payment statuses, manage delegates, and access all the tools you need to coordinate your zone effectively.
        </p>
      </header>

      <ZoneSummary />

      {(rows.isError || activity.isError) && (
        <p role="alert" className="text-sm text-destructive">
          Some dashboard data could not be loaded.{' '}
          <button type="button" className="font-semibold underline underline-offset-4" onClick={() => void Promise.all([rows.refetch(), activity.refetch()])}>
            Try again
          </button>
        </p>
      )}

      <div className="grid items-start gap-4 lg:grid-cols-2 xl:grid-cols-12">
        <RegistrationTrends data={trend} range={range} onRangeChange={setRange} className="lg:col-span-2 xl:col-span-5" />
        <DesignationBreakdown data={designations} className="xl:col-span-4" />
        <RecentActivity items={activity.data ?? []} className="xl:col-span-3 xl:row-span-2" />
        <QuickActions className="lg:col-span-2 xl:col-span-9" />
      </div>
    </PageContainer>
  )
}
