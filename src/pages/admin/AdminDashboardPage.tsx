import { useQuery } from '@tanstack/react-query'
import { Search, Trophy } from 'lucide-react'
import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/router/paths'
import { GlassCard } from '@/components/shared/GlassCard'
import { PageContainer } from '@/components/shared/PageContainer'
import { allocationStatus, fetchZoneAllocations, type AllocationStatus } from '@/features/allocations/api'
import { supabase } from '@/lib/supabase'

const statusLabel: Record<AllocationStatus, string> = {
  exhausted: 'Exhausted',
  approaching: 'Approaching limit',
  healthy: 'Healthy',
  unallocated: 'No allocation',
}

const statusTone: Record<AllocationStatus, string> = {
  exhausted: 'bg-rose-50 text-rose-700',
  approaching: 'bg-amber-50 text-amber-700',
  healthy: 'bg-emerald-50 text-emerald-700',
  unallocated: 'bg-slate-100 text-slate-600',
}

const fieldClass =
  'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'

export default function AdminDashboardPage() {
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | AllocationStatus>('all')

  const summary = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => {
      const count = () => supabase.from('registrations').select('id', { count: 'exact', head: true }).eq('registration_status', 'registered')
      const [delegates, paid, unpaid, zones, capacity, categories] = await Promise.all([
        count(),
        count().eq('payment_status', 'paid'),
        count().eq('payment_status', 'unpaid'),
        supabase.from('zones').select('id', { count: 'exact', head: true }),
        supabase.from('zone_registration_capacity').select('approved_spaces, used_spaces'),
        supabase.from('registrations').select('designation').eq('registration_status', 'registered'),
      ])
      for (const result of [delegates, paid, unpaid, zones, capacity, categories]) if (result.error) throw result.error
      const approved = (capacity.data ?? []).reduce((sum, row) => sum + row.approved_spaces, 0)
      const used = (capacity.data ?? []).reduce((sum, row) => sum + row.used_spaces, 0)
      const categoryCounts = new Map<string, number>()
      for (const row of categories.data ?? []) {
        const category = row.designation ?? 'Uncategorized'
        categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1)
      }
      return {
        delegates: delegates.count ?? 0,
        paid: paid.count ?? 0,
        unpaid: unpaid.count ?? 0,
        zones: zones.count ?? 0,
        approved,
        used,
        remaining: Math.max(approved - used, 0),
        categoryCounts: [...categoryCounts.entries()].sort((a, b) => b[1] - a[1]),
      }
    },
  })

  const allocations = useQuery({ queryKey: ['zone-allocations'], queryFn: fetchZoneAllocations })

  const rows = useMemo(() => allocations.data ?? [], [allocations.data])
  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase()
    return rows.filter((zone) => {
      if (statusFilter !== 'all' && allocationStatus(zone) !== statusFilter) return false
      if (!term) return true
      return `${zone.zone_name} ${zone.zone_id_code ?? ''}`.toLowerCase().includes(term)
    })
  }, [rows, search, statusFilter])

  const totals = useMemo(() => {
    const withAllocation = rows.filter((zone) => zone.approved_spaces > 0)
    return {
      zonesWithAllocation: withAllocation.length,
      approved: withAllocation.reduce((sum, zone) => sum + zone.approved_spaces, 0),
      used: withAllocation.reduce((sum, zone) => sum + zone.used_spaces, 0),
      remaining: withAllocation.reduce((sum, zone) => sum + zone.remaining_spaces, 0),
      approaching: withAllocation.filter((zone) => allocationStatus(zone) === 'approaching').length,
      exhausted: withAllocation.filter((zone) => allocationStatus(zone) === 'exhausted').length,
    }
  }, [rows])

  const topZones = useMemo(
    () => [...rows].filter((zone) => zone.approved_spaces > 0).sort((a, b) => b.used_spaces - a.used_spaces).slice(0, 5),
    [rows],
  )

  const cards = [
    { label: 'Delegates', value: summary.data?.delegates },
    { label: 'Paid', value: summary.data?.paid },
    { label: 'Unpaid', value: summary.data?.unpaid },
    { label: 'Zones', value: summary.data?.zones },
    { label: 'Approved spaces', value: summary.data?.approved },
    { label: 'Used spaces', value: summary.data?.used },
    { label: 'Remaining spaces', value: summary.data?.remaining },
  ]
  const navigation = [
    { to: paths.admin.delegates, title: 'Delegates', description: 'Search and manage registrations.' },
    { to: paths.admin.books, title: 'Books & Publications', description: 'Generate delegate books and exports.' },
    { to: paths.admin.zones, title: 'Zones', description: 'Manage zone staff and assignments.' },
    { to: paths.admin.payments, title: 'Payments', description: 'Review and confirm delegate payments.' },
    { to: paths.admin.imports, title: 'Imports', description: 'Review bulk registration imports.' },
    { to: paths.admin.exports, title: 'Exports', description: 'Access registration and payment exports.' },
  ]

  return (
    <PageContainer className="grid gap-8 py-10">
      <header>
        <h1 className="text-3xl font-bold">HQ Dashboard</h1>
        <p className="mt-2 text-muted-foreground">ITPLC 2027 registration and zone management overview.</p>
      </header>
      {summary.isError ? (
        <p role="alert" className="text-destructive">
          Dashboard statistics could not be loaded.{' '}
          <button type="button" className="font-semibold underline" onClick={() => void summary.refetch()}>Try again</button>
        </p>
      ) : (
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => (
            <GlassCard key={card.label}>
              <dt className="text-sm text-muted-foreground">{card.label}</dt>
              <dd className="mt-1 font-display text-4xl font-bold">{summary.isPending ? '…' : card.value}</dd>
            </GlassCard>
          ))}
        </dl>
      )}

      <section className="grid gap-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold">Zone registration allocation</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              {totals.zonesWithAllocation} zone(s) with approved spaces · {totals.approved.toLocaleString()} allocated · {totals.used.toLocaleString()} used · {totals.remaining.toLocaleString()} remaining
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">{totals.approaching} approaching</span>
            <span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-semibold text-rose-700">{totals.exhausted} exhausted</span>
          </div>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-[minmax(12rem,1fr)_auto]">
          <div className="relative">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
            <input
              type="search"
              aria-label="Search zones"
              placeholder="Search zones"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              className={`${fieldClass} pl-10`}
            />
          </div>
          <select
            aria-label="Filter by allocation status"
            className={fieldClass}
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value as typeof statusFilter)}
          >
            <option value="all">All statuses</option>
            <option value="healthy">Healthy</option>
            <option value="approaching">Approaching limit</option>
            <option value="exhausted">Exhausted</option>
            <option value="unallocated">No allocation</option>
          </select>
        </div>

        {allocations.isError ? <p role="alert" className="text-sm text-destructive">Zone allocations could not be loaded.</p> : null}
        {allocations.isPending ? <p className="text-sm text-muted-foreground">Loading zone allocations…</p> : null}
        {allocations.data && filtered.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">No zones match these filters.</p>
        ) : null}
        {filtered.length > 0 ? (
          <div className="overflow-x-auto rounded-2xl border border-border bg-white/80">
            <table className="w-full min-w-[52rem] text-left text-sm">
              <thead className="bg-secondary text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">Zone</th>
                  <th className="px-4 py-3 text-right font-semibold">Confirmed payment</th>
                  <th className="px-4 py-3 text-right font-semibold">Approved</th>
                  <th className="px-4 py-3 text-right font-semibold">Used</th>
                  <th className="px-4 py-3 text-right font-semibold">Remaining</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((zone) => {
                  const status = allocationStatus(zone)
                  return (
                    <tr key={zone.zone_id} className="hover:bg-muted/30">
                      <td className="px-4 py-3 font-medium">
                        {zone.zone_name}
                        {zone.zone_id_code ? <span className="block text-xs text-muted-foreground">{zone.zone_id_code}</span> : null}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums">{zone.confirmed_amount.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{zone.approved_spaces.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{zone.used_spaces.toLocaleString()}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums">{zone.remaining_spaces.toLocaleString()}</td>
                      <td className="px-4 py-3">
                        <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${statusTone[status]}`}>{statusLabel[status]}</span>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      {topZones.length > 0 ? (
        <section className="rounded-2xl border border-border bg-white/80 p-5">
          <h2 className="flex items-center gap-2 text-lg font-bold">
            <Trophy aria-hidden className="size-5 text-amber-500" />
            Top performing zones
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">Ranked by confirmed paid delegates (spaces used).</p>
          <ol className="mt-4 grid gap-2.5">
            {topZones.map((zone, index) => (
              <li key={zone.zone_id} className="flex items-center justify-between gap-3 rounded-xl bg-muted/30 px-4 py-3">
                <span className="flex min-w-0 items-center gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-bold text-primary">{index + 1}</span>
                  <span className="truncate font-medium">{zone.zone_name}</span>
                </span>
                <span className="shrink-0 text-sm text-muted-foreground">
                  <span className="font-display text-base font-bold text-foreground">{zone.used_spaces.toLocaleString()}</span> / {zone.approved_spaces.toLocaleString()} used
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {summary.data?.categoryCounts?.length ? (
        <section className="rounded-2xl border border-border bg-white/80 p-5">
          <h2 className="text-lg font-bold">Registered delegates by category</h2>
          <dl className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {summary.data.categoryCounts.map(([category, count]) => (
              <div key={category} className="flex items-center justify-between gap-3 rounded-xl bg-muted/30 px-4 py-3">
                <dt className="text-sm text-muted-foreground">{category}</dt>
                <dd className="font-bold">{count}</dd>
              </div>
            ))}
          </dl>
        </section>
      ) : null}

      <section>
        <h2 className="mb-4 text-xl font-bold">Administration</h2>
        <nav aria-label="HQ dashboard navigation" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {navigation.map((item) => (
            <Link key={item.to} to={item.to} className="rounded-2xl border border-border bg-white/60 p-5 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <h3 className="font-semibold">{item.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
            </Link>
          ))}
        </nav>
      </section>
    </PageContainer>
  )
}