// import { useQuery } from '@tanstack/react-query'
// import { Search } from 'lucide-react'
// import { useMemo, useState } from 'react'
// import { Link } from 'react-router-dom'

// import { paths } from '@/app/router/paths'
// import { GlassCard } from '@/components/shared/GlassCard'
// import { PageContainer } from '@/components/shared/PageContainer'
// import { allocationStatus, fetchZoneAllocations, type AllocationStatus } from '@/features/allocations/api'
// import { fetchZoneAnalytics } from '@/features/zones/api'
// import { supabase } from '@/lib/supabase'

// const statusLabel: Record<AllocationStatus, string> = {
//   exhausted: 'Exhausted',
//   approaching: 'Approaching limit',
//   healthy: 'Healthy',
//   unallocated: 'No allocation',
// }

// const statusTone: Record<AllocationStatus, string> = {
//   exhausted: 'bg-rose-50 text-rose-700',
//   approaching: 'bg-amber-50 text-amber-700',
//   healthy: 'bg-emerald-50 text-emerald-700',
//   unallocated: 'bg-slate-100 text-slate-600',
// }

// const fieldClass =
//   'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'

// export default function AdminDashboardPage() {
//   const [tab, setTab] = useState<'top' | 'allocation'>('top')
//   const [search, setSearch] = useState('')
//   const [statusFilter, setStatusFilter] = useState<'all' | AllocationStatus>('all')

//   const summary = useQuery({
//     queryKey: ['admin-dashboard'],
//     queryFn: async () => {
//       const count = () => supabase.from('registrations').select('id', { count: 'exact', head: true }).eq('registration_status', 'registered')
//       const [delegates, paid, unpaid, zones, capacity, categories] = await Promise.all([
//         count(),
//         count().eq('payment_status', 'paid'),
//         count().eq('payment_status', 'unpaid'),
//         supabase.from('zones').select('id', { count: 'exact', head: true }),
//         supabase.from('zone_registration_capacity').select('approved_spaces, used_spaces'),
//         supabase.from('registrations').select('designation').eq('registration_status', 'registered'),
//       ])
//       for (const result of [delegates, paid, unpaid, zones, capacity, categories]) if (result.error) throw result.error
//       const approved = (capacity.data ?? []).reduce((sum, row) => sum + row.approved_spaces, 0)
//       const used = (capacity.data ?? []).reduce((sum, row) => sum + row.used_spaces, 0)
//       const categoryCounts = new Map<string, number>()
//       for (const row of categories.data ?? []) {
//         const category = row.designation ?? 'Uncategorized'
//         categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1)
//       }
//       return {
//         delegates: delegates.count ?? 0,
//         paid: paid.count ?? 0,
//         unpaid: unpaid.count ?? 0,
//         zones: zones.count ?? 0,
//         approved,
//         used,
//         remaining: Math.max(approved - used, 0),
//         categoryCounts: [...categoryCounts.entries()].sort((a, b) => b[1] - a[1]),
//       }
//     },
//   })

//   const allocations = useQuery({ queryKey: ['zone-allocations'], queryFn: fetchZoneAllocations })
//   const analytics = useQuery({ queryKey: ['zone-analytics'], queryFn: fetchZoneAnalytics })

//   const allocationRows = useMemo(() => allocations.data ?? [], [allocations.data])
//   const analyticsRows = useMemo(() => analytics.data ?? [], [analytics.data])

//   const allocationByZone = useMemo(
//     () => new Map(allocationRows.map((zone) => [zone.zone_id, zone])),
//     [allocationRows],
//   )

//   const filteredAllocations = useMemo(() => {
//     const term = search.trim().toLowerCase()
//     return allocationRows.filter((zone) => {
//       if (statusFilter !== 'all' && allocationStatus(zone) !== statusFilter) return false
//       if (!term) return true
//       return `${zone.zone_name} ${zone.zone_id_code ?? ''}`.toLowerCase().includes(term)
//     })
//   }, [allocationRows, search, statusFilter])

//   const topZones = useMemo(() => {
//     const term = search.trim().toLowerCase()
//     const rows = term
//       ? analyticsRows.filter((zone) => `${zone.zone_name} ${zone.zone_id_code ?? ''}`.toLowerCase().includes(term))
//       : analyticsRows
//     return [...rows].sort((a, b) => b.total_registered - a.total_registered).slice(0, 20)
//   }, [analyticsRows, search])

//   const totals = useMemo(() => {
//     const withAllocation = allocationRows.filter((zone) => zone.approved_spaces > 0)
//     return {
//       zonesWithAllocation: withAllocation.length,
//       approved: withAllocation.reduce((sum, zone) => sum + zone.approved_spaces, 0),
//       used: withAllocation.reduce((sum, zone) => sum + zone.used_spaces, 0),
//       remaining: withAllocation.reduce((sum, zone) => sum + zone.remaining_spaces, 0),
//       approaching: withAllocation.filter((zone) => allocationStatus(zone) === 'approaching').length,
//       exhausted: withAllocation.filter((zone) => allocationStatus(zone) === 'exhausted').length,
//     }
//   }, [allocationRows])

//   const cards = [
//     { label: 'Delegates', value: summary.data?.delegates },
//     { label: 'Paid', value: summary.data?.paid },
//     { label: 'Unpaid', value: summary.data?.unpaid },
//     { label: 'Zones', value: summary.data?.zones },
//     { label: 'Approved Espees', value: summary.data?.approved },
//     { label: 'Used Espees', value: summary.data?.used },
//     { label: 'Remaining Espees', value: summary.data?.remaining },
//   ]
//   const navigation = [
//     { to: paths.admin.delegates, title: 'Delegates', description: 'Search and manage registrations.' },
//     { to: paths.admin.zones, title: 'Zones', description: 'Zone analytics, activation and staff.' },
//     { to: paths.admin.payments, title: 'Payments', description: 'Approve zone payments and allocate Espees.' },
//     { to: paths.admin.kingspass, title: 'KingsPass Export', description: 'Prepare and track KingsPass exports.' },
//     { to: paths.admin.imports, title: 'Imports', description: 'Review bulk registration imports.' },
//     { to: paths.admin.exports, title: 'Exports', description: 'Access registration and payment exports.' },
//     { to: paths.admin.toolsPass, title: 'Kings Pass Activation', description: 'Approve and activate Kings Passes.' },
//   ]

//   const tabs = [
//     { id: 'top' as const, label: 'Top Performing Zones' },
//     { id: 'allocation' as const, label: 'Zone Allocation' },
//   ]

//   return (
//     <PageContainer className="grid gap-8 py-10">
//       <header>
//         <h1 className="text-3xl font-bold">HQ Dashboard</h1>
//         <p className="mt-2 text-muted-foreground">ITYPLC 2027 registration and zone management overview.</p>
//       </header>

//       {summary.isError ? (
//         <p role="alert" className="text-destructive">
//           Dashboard statistics could not be loaded.{' '}
//           <button type="button" className="font-semibold underline" onClick={() => void summary.refetch()}>Try again</button>
//         </p>
//       ) : (
//         <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
//           {cards.map((card) => (
//             <GlassCard key={card.label}>
//               <dt className="text-sm text-muted-foreground">{card.label}</dt>
//               <dd className="mt-1 font-display text-4xl font-bold">{summary.isPending ? '…' : card.value}</dd>
//             </GlassCard>
//           ))}
//         </dl>
//       )}

//       <div role="tablist" aria-label="HQ dashboard sections" className="flex gap-1 border-b border-border">
//         {tabs.map((item) => (
//           <button
//             key={item.id}
//             type="button"
//             role="tab"
//             aria-selected={tab === item.id}
//             onClick={() => setTab(item.id)}
//             className={
//               'px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ' +
//               (tab === item.id
//                 ? 'border-b-2 border-primary text-foreground'
//                 : 'border-b-2 border-transparent text-muted-foreground hover:text-foreground')
//             }
//           >
//             {item.label}
//           </button>
//         ))}
//       </div>

//       <div className="grid gap-2.5 sm:grid-cols-[minmax(12rem,1fr)_auto]">
//         <div className="relative">
//           <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
//           <input
//             type="search"
//             aria-label={tab === 'top' ? 'Search zones' : 'Search zones'}
//             placeholder="Search zones"
//             value={search}
//             onChange={(event) => setSearch(event.target.value)}
//             className={`${fieldClass} pl-10`}
//           />
//         </div>
//         {tab === 'allocation' ? (
//           <select
//             aria-label="Filter by allocation status"
//             className={fieldClass}
//             value={statusFilter}
//             onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
//           >
//             <option value="all">All statuses</option>
//             <option value="healthy">Healthy</option>
//             <option value="approaching">Approaching limit</option>
//             <option value="exhausted">Exhausted</option>
//             <option value="unallocated">No allocation</option>
//           </select>
//         ) : null}
//       </div>

//       {tab === 'top' ? (
//         <section className="grid gap-3">
//           <div>
//             <h2 className="text-xl font-bold">Top Performing Zones</h2>
//             <p className="mt-1 text-sm text-muted-foreground">The 20 zones with the most registered delegates.</p>
//           </div>
//           {analytics.isError ? <p role="alert" className="text-sm text-destructive">Zone performance could not be loaded.</p> : null}
//           {analytics.isPending ? <p className="text-sm text-muted-foreground">Loading zone performance…</p> : null}
//           {analytics.data && topZones.length === 0 ? (
//             <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No zones match “{search}”.</p>
//           ) : null}
//           {topZones.length > 0 ? (
//             <div className="overflow-x-auto rounded-2xl border border-border bg-white/80">
//               <table className="w-full min-w-[46rem] text-left text-sm">
//                 <thead className="bg-secondary text-xs text-muted-foreground">
//                   <tr>
//                     <th className="px-4 py-3 font-semibold">#</th>
//                     <th className="px-4 py-3 font-semibold">Zone</th>
//                     <th className="px-4 py-3 text-right font-semibold">Registered</th>
//                     <th className="px-4 py-3 text-right font-semibold">Paid</th>
//                     <th className="px-4 py-3 text-right font-semibold">Unpaid</th>
//                     <th className="px-4 py-3 text-right font-semibold">Remaining Espees</th>
//                     <th className="px-4 py-3 font-semibold">
//                       <span className="sr-only">Actions</span>
//                     </th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-border">
//                   {topZones.map((zone, index) => {
//                     const allocation = allocationByZone.get(zone.zone_id)
//                     return (
//                       <tr key={zone.zone_id} className="hover:bg-muted/30">
//                         <td className="px-4 py-3 text-muted-foreground tabular-nums">{index + 1}</td>
//                         <td className="px-4 py-3 font-medium">
//                           {zone.zone_name}
//                           {zone.zone_id_code ? <span className="block text-xs text-muted-foreground">{zone.zone_id_code}</span> : null}
//                         </td>
//                         <td className="px-4 py-3 text-right font-semibold tabular-nums">{zone.total_registered}</td>
//                         <td className="px-4 py-3 text-right tabular-nums">{zone.paid}</td>
//                         <td className="px-4 py-3 text-right tabular-nums">{zone.unpaid}</td>
//                         <td className="px-4 py-3 text-right tabular-nums">{allocation ? allocation.remaining_spaces : 0}</td>
//                         <td className="px-4 py-3 text-right">
//                           <Link to={paths.admin.zones} className="text-xs font-semibold text-primary hover:underline">
//                             View
//                           </Link>
//                         </td>
//                       </tr>
//                     )
//                   })}
//                 </tbody>
//               </table>
//             </div>
//           ) : null}
//         </section>
//       ) : (
//         <section className="grid gap-4">
//           <div className="flex flex-wrap items-end justify-between gap-3">
//             <div>
//               <h2 className="text-xl font-bold">Zone Allocation</h2>
//               <p className="mt-1 text-sm text-muted-foreground">
//                 {totals.zonesWithAllocation} zone(s) with approved Espees · {totals.approved.toLocaleString()} allocated · {totals.used.toLocaleString()} used · {totals.remaining.toLocaleString()} remaining
//               </p>
//             </div>
//             <div className="flex flex-wrap gap-2">
//               <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">{totals.approaching} approaching</span>
//               <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">{totals.exhausted} exhausted</span>
//             </div>
//           </div>

//           {allocations.isError ? <p role="alert" className="text-sm text-destructive">Zone allocations could not be loaded.</p> : null}
//           {allocations.isPending ? <p className="text-sm text-muted-foreground">Loading zone allocations…</p> : null}
//           {allocations.data && filteredAllocations.length === 0 ? (
//             <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No zones match these filters.</p>
//           ) : null}
//           {filteredAllocations.length > 0 ? (
//             <div className="overflow-x-auto rounded-2xl border border-border bg-white/80">
//               <table className="w-full min-w-[52rem] text-left text-sm">
//                 <thead className="bg-secondary text-xs text-muted-foreground">
//                   <tr>
//                     <th className="px-4 py-3 font-semibold">Zone</th>
//                     <th className="px-4 py-3 text-right font-semibold">Confirmed payment</th>
//                     <th className="px-4 py-3 text-right font-semibold">Approved Espees</th>
//                     <th className="px-4 py-3 text-right font-semibold">Used Espees</th>
//                     <th className="px-4 py-3 text-right font-semibold">Remaining Espees</th>
//                     <th className="px-4 py-3 font-semibold">Status</th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-border">
//                   {filteredAllocations.map((zone) => {
//                     const status = allocationStatus(zone)
//                     return (
//                       <tr key={zone.zone_id} className="hover:bg-muted/30">
//                         <td className="px-4 py-3 font-medium">
//                           {zone.zone_name}
//                           {zone.zone_id_code ? <span className="block text-xs text-muted-foreground">{zone.zone_id_code}</span> : null}
//                         </td>
//                         <td className="px-4 py-3 text-right tabular-nums">{zone.confirmed_amount.toLocaleString()}</td>
//                         <td className="px-4 py-3 text-right tabular-nums">{zone.approved_spaces.toLocaleString()}</td>
//                         <td className="px-4 py-3 text-right tabular-nums">{zone.used_spaces.toLocaleString()}</td>
//                         <td className="px-4 py-3 text-right font-semibold tabular-nums">{zone.remaining_spaces.toLocaleString()}</td>
//                         <td className="px-4 py-3">
//                           <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusTone[status]}`}>{statusLabel[status]}</span>
//                         </td>
//                       </tr>
//                     )
//                   })}
//                 </tbody>
//               </table>
//             </div>
//           ) : null}
//         </section>
//       )}

//       {summary.data?.categoryCounts?.length ? (
//         <section className="rounded-2xl border border-border bg-white/80 p-5">
//           <h2 className="text-lg font-bold">Registered delegates by category</h2>
//           <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
//             {summary.data.categoryCounts.map(([category, count]) => (
//               <div key={category} className="flex items-center justify-between gap-3 rounded-xl bg-muted/30 px-4 py-3">
//                 <dt className="text-sm text-muted-foreground">{category}</dt>
//                 <dd className="font-bold">{count}</dd>
//               </div>
//             ))}
//           </dl>
//         </section>
//       ) : null}

//       <section>
//         <h2 className="mb-4 text-xl font-bold">Administration</h2>
//         <nav aria-label="HQ dashboard navigation" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
//           {navigation.map((item) => (
//             <Link key={item.to} to={item.to} className="rounded-2xl border border-border bg-white/60 p-5 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
//               <h3 className="font-semibold">{item.title}</h3>
//               <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
//             </Link>
//           ))}
//         </nav>
//       </section>
//     </PageContainer>
//   )
// }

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
import { fetchZoneAnalytics } from '@/features/zones/api'

const formatDay = (date: Date, withYear = false) => date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', ...(withYear ? { year: 'numeric' } : {}) })

export default function AdminDashboardPage() {
  const { profile } = useAuth()

  // Key stays under 'admin-dashboard' so the existing realtime hook refreshes it.
  const summary = useQuery({ queryKey: ['admin-dashboard'], queryFn: fetchHqSummary })
  const daily = useQuery({ queryKey: ['hq-dashboard', 'daily'], queryFn: () => fetchHqDaily(90), staleTime: 60_000 })
  const activity = useQuery({ queryKey: ['hq-dashboard', 'activity'], queryFn: fetchHqActivity, staleTime: 30_000, refetchInterval: 60_000 })
  const allocations = useQuery({ queryKey: ['zone-allocations'], queryFn: fetchZoneAllocations })
  const analytics = useQuery({ queryKey: ['zone-analytics'], queryFn: fetchZoneAnalytics })

  const espeesPaid = useMemo(
    () => (allocations.data ? allocations.data.reduce((sum, zone) => sum + Number(zone.confirmed_amount), 0) : undefined),
    [allocations.data],
  )

  const range = useMemo(() => {
    const end = new Date()
    const start = new Date()
    start.setDate(end.getDate() - 30)
    return `${formatDay(start)} – ${formatDay(end, true)}`
  }, [])

  const name = profile?.display_name?.trim() || 'Administrator'

  return (
    <PageContainer className="grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-5 py-6 sm:py-8">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Welcome, {name}!</h1>
          <p className="mt-1.5 text-sm text-muted-foreground">Here’s an overview of the ITYPLC 2027 registration and payment activities.</p>
        </div>
        <p className="inline-flex items-center gap-2 rounded-full border border-border bg-white px-4 py-2 text-sm font-medium" title="The last 30 days">
          <CalendarDays aria-hidden className="size-4 text-primary" />
          <span className="sr-only">Period: </span>
          {range}
        </p>
      </header>

      {summary.isError ? (
        <p role="alert" className="text-destructive">
          Dashboard statistics could not be loaded.{' '}
          <button type="button" className="font-semibold underline" onClick={() => void summary.refetch()}>Try again</button>
        </p>
      ) : null}

      <HqStatCards summary={summary.data} espeesPaid={espeesPaid} />

      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <TrendChart days={daily.data} loading={daily.isPending} failed={daily.isError} />
        <TopZonesPanel zones={analytics.data} loading={analytics.isPending} failed={analytics.isError} />
      </div>

      {/* Designation Breakdown and Payment Overview are wider than Recent Activity on large screens. */}
      <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1.25fr)_minmax(0,1fr)]">
        <DesignationBreakdown summary={summary.data} loading={summary.isPending} failed={summary.isError} />
        <PaymentOverview summary={summary.data} loading={summary.isPending} failed={summary.isError} />
        <RecentActivity items={activity.data} loading={activity.isPending} failed={activity.isError} />
      </div>

      <ZoneAllocationPanel rows={allocations.data} loading={allocations.isPending} failed={allocations.isError} />
    </PageContainer>
  )
}