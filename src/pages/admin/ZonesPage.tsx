import { useQuery } from '@tanstack/react-query'
import { Settings2, ChartColumn } from 'lucide-react'
import { useMemo, useState, type KeyboardEvent } from 'react'

import { PageContainer } from '@/components/shared/PageContainer'
import { NAVY } from '@/features/auth/authStyles'
import { fetchZoneAllocations } from '@/features/allocations/api'
import { fetchHqDaily, fetchHqSummary } from '@/features/dashboard/hq/hqApi'
import { fetchDelegateProgress } from '@/features/dashboard/api'
import { downloadCsv } from '@/features/participants/hq/delegatesCsv'
import { fetchZoneAnalytics } from '@/features/zones/api'
import { TopZonesCard } from '@/features/zones/hq/TopZonesCard'
import { ZoneManagementDialog } from '@/features/zones/hq/ZoneManagementDialog'
import { ZonePerformanceChart } from '@/features/zones/hq/ZonePerformanceChart'
import { ZoneStatStrip } from '@/features/zones/hq/ZoneStatStrip'
import { ZonesPanel } from '@/features/zones/hq/ZonesPanel'
import { STATUS_LABEL, ZONE_DIRECTORY_KEY, buildZoneRows, fetchZoneDirectory, type ZoneSort, type ZoneSummary } from '@/features/zones/hq/zoneData'
import { cn } from '@/lib/utils'

type Tab = 'analytics' | 'activation'
const TABS = [
  { id: 'analytics' as const, label: 'Zone Analytics', icon: ChartColumn },
  { id: 'activation' as const, label: 'Activation & Staff', icon: Settings2 },
]

export default function ZonesPage() {
  const directory = useQuery({ queryKey: ZONE_DIRECTORY_KEY, queryFn: fetchZoneDirectory })
  const analytics = useQuery({ queryKey: ['zone-analytics'], queryFn: fetchZoneAnalytics })
  const allocations = useQuery({ queryKey: ['zone-allocations'], queryFn: fetchZoneAllocations })
  const targets = useQuery({ queryKey: ['admin-dashboard', 'delegate-targets'], queryFn: fetchDelegateProgress })
  const summary = useQuery({ queryKey: ['admin-dashboard'], queryFn: fetchHqSummary })
  const daily = useQuery({ queryKey: ['hq-dashboard', 'daily'], queryFn: () => fetchHqDaily(90), staleTime: 60_000 })

  const [tab, setTab] = useState<Tab>('analytics')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [forcedSort, setForcedSort] = useState<ZoneSort | undefined>()

  const rows = useMemo(
    () => (directory.data && analytics.data ? buildZoneRows(directory.data, analytics.data, allocations.data ?? [], targets.data ?? []) : undefined),
    [directory.data, analytics.data, allocations.data, targets.data],
  )
  const loading = directory.isPending || analytics.isPending
  const failed = directory.isError || analytics.isError
  const selected = rows?.find((row) => row.zone.id === selectedId)

  function exportZones(list: ZoneSummary[]) {
    downloadCsv(`itplc-zones-${new Date().toISOString().slice(0, 10)}.csv`, [
      ['Zone ID', 'Zone Name', 'Status', 'Registrations', 'Delegate Target', 'Paid', 'Unpaid', 'Pending', 'Zone Managers', 'Cell Leaders', 'Confirmed Espees', 'Activated', 'Admin Email'],
      ...list.map((r) => [
        r.zone.zone_id_code ?? '',
        r.zone.name,
        STATUS_LABEL[r.status],
        String(r.registered),
        String(r.target),
        String(r.paid),
        String(r.unpaid),
        String(r.pending),
        String(r.managers),
        String(r.cellLeaders),
        String(r.espees),
        r.zone.activated_at ?? '',
        r.zone.admin_email ?? '',
      ]),
    ])
  }

  // Arrow keys move between the two tabs, as a tablist should.
  function onTabKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
    event.preventDefault()
    const next = tab === 'analytics' ? 'activation' : 'analytics'
    setTab(next)
    document.getElementById(`zones-tab-${next}`)?.focus()
  }

  return (
    <PageContainer className="grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-5 py-6 sm:py-8">
      <header className="flex items-center gap-4">
        {/* <span aria-hidden className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary sm:size-16">
          <MapPinned className="size-7 sm:size-8" strokeWidth={1.8} />
        </span> */}
        <div>
          <h1 className="font-display text-2xl font-bold sm:text-3xl" style={{ color: NAVY }}>Zones</h1>
          <p className="mt-1 text-sm text-black">
            Review zone performance and manage activation, authorization codes and staff accounts.
          </p>
        </div>
      </header>

      <div role="tablist" aria-label="Zones sections" onKeyDown={onTabKey} className="flex gap-1 border-b border-border">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            id={`zones-tab-${id}`}
            type="button"
            role="tab"
            aria-selected={tab === id}
            aria-controls={`zones-panel-${id}`}
            tabIndex={tab === id ? 0 : -1}
            onClick={() => setTab(id)}
            className={cn(
              '-mb-px inline-flex items-center gap-2 border-b-2 px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              tab === id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            <Icon aria-hidden className="size-4" />
            {label}
          </button>
        ))}
      </div>

      <ZoneStatStrip rows={rows} />

      <div role="tabpanel" id={`zones-panel-${tab}`} aria-labelledby={`zones-tab-${tab}`} className="grid min-w-0 gap-5">
        <ZonesPanel
          key={tab}
          mode={tab}
          rows={rows}
          loading={loading}
          failed={failed}
          onView={setSelectedId}
          onExport={exportZones}
          forcedSort={tab === 'analytics' ? forcedSort : undefined}
        />

        {tab === 'analytics' ? (
          <div className="grid items-start gap-5 xl:grid-cols-2">
            <ZonePerformanceChart days={daily.data} summary={summary.data} loading={daily.isPending || summary.isPending} failed={daily.isError || summary.isError} />
            <TopZonesCard
              rows={rows}
              loading={loading}
              failed={failed}
              onViewAll={() => {
                setForcedSort({ key: 'registered', dir: 'desc' })
                document.getElementById('zones-panel-analytics')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }}
            />
          </div>
        ) : null}
      </div>

      <ZoneManagementDialog zone={selected?.zone ?? null} analytics={selected?.analytics} onClose={() => setSelectedId(null)} />
    </PageContainer>
  )
}
