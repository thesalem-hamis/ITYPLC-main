// import { Link } from 'react-router-dom'
// import { paths } from '@/app/router/paths'
// import { PageContainer } from '@/components/shared/PageContainer'
// import { ZoneSummary } from '@/features/dashboard/ZoneSummary'

// const links = [
//   { to: paths.zone.addDelegate, label: 'Add Delegate' },
//   { to: paths.zone.bulkUpload, label: 'Bulk Upload' },
//   { to: paths.zone.delegates, label: 'View Delegates' },
//   { to: paths.zone.payments, label: 'Manage Payments' },
// ]

// export default function ZoneDashboardPage() {
//   return (
//     <PageContainer className="grid gap-8 py-10">
//       <header>
//         <h1 className="text-3xl font-bold">Welcome, Esteemed Zonal Manager!</h1>
//         <p className="mt-3 max-w-3xl leading-7 text-muted-foreground">
//           This is your zone management dashboard for ITYPLC 2027. Here, you can monitor registrations, track payment statuses, manage delegates, and access all the tools you need to coordinate your zone effectively.
//         </p>
//       </header>
//       <ZoneSummary />
//       <section>
//         <h2 className="mb-4 text-xl font-bold">Quick Actions</h2>
//         <nav aria-label="Quick actions" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
//         {links.map((link) => (
//           <Link key={link.to} to={link.to} className="rounded-2xl border border-border bg-white/60 px-5 py-4 text-sm font-semibold hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
//             {link.label}
//           </Link>
//         ))}
//         </nav>
//       </section>
//     </PageContainer>
//   )
// }
import { useIsFetching, useQueryClient } from '@tanstack/react-query'
import { RefreshCw } from 'lucide-react'

import { PageContainer } from '@/components/shared/PageContainer'
import { PINK } from '@/features/auth/authStyles'
import { COUNTS_QUERY_KEY } from '@/features/dashboard/api'
import { QuickActions } from '@/features/dashboard/QuickActions'
import { ZoneSummary } from '@/features/dashboard/ZoneSummary'

function RefreshButton() {
  const queryClient = useQueryClient()
  const isRefreshing = useIsFetching({ queryKey: COUNTS_QUERY_KEY }) > 0

  return (
    <button
      type="button"
      onClick={() => void queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY })}
      disabled={isRefreshing}
      aria-label="Refresh dashboard"
      className="inline-flex h-9 shrink-0 items-center gap-2 rounded-full border border-border bg-white px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-default disabled:opacity-70 sm:px-3.5"
    >
      <RefreshCw size={15} strokeWidth={1.9} aria-hidden className={isRefreshing ? 'animate-spin motion-reduce:animate-none' : ''} />
      <span className="hidden sm:inline">{isRefreshing ? 'Refreshing' : 'Refresh'}</span>
    </button>
  )
}

export default function ZoneDashboardPage() {
  return (
    <PageContainer className="grid grid-cols-[minmax(0,1fr)] gap-6 py-5 sm:gap-8 sm:py-8">
      <header>
        <p className="mb-3 inline-flex items-center gap-2 rounded-full border border-border bg-white px-3 py-1 text-xs font-semibold sm:text-sm" style={{ color: PINK }}>
          <span aria-hidden className="size-1.5 rounded-full" style={{ backgroundColor: PINK }} />
          Zone dashboard
        </p>

        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl leading-[1.1] font-bold text-balance sm:text-3xl">
            Welcome, Esteemed <span style={{ color: PINK }}>Zonal Manager!</span>
          </h1>
          <RefreshButton />
        </div>

        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground sm:mt-3">
          This is your zone management dashboard for ITPLC 2027. Here, you can monitor registrations, track payment statuses, manage delegates, and access all the tools you need to coordinate your zone effectively.
        </p>
      </header>

      <ZoneSummary />

      <section>
        <h2 className="mb-2.5 font-display text-base font-bold sm:mb-3 sm:text-lg">Quick Actions</h2>
        <QuickActions />
      </section>
    </PageContainer>
  )
}