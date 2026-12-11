import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Search, Target } from 'lucide-react'
import { useMemo, useState } from 'react'

import { PageContainer } from '@/components/shared/PageContainer'
import { BLUE, NAVY } from '@/features/auth/authStyles'
import { fetchDelegateProgress, updateZoneDelegateTarget, type DelegateProgressRow } from '@/features/dashboard/api'
import { cn } from '@/lib/utils'

const QUERY_KEY = ['admin-dashboard', 'delegate-targets'] as const
const EMPTY_ROWS: DelegateProgressRow[] = []

type SortMode = 'code' | 'target' | 'registered' | 'pct'

const fmtPct = (pct: number) => (pct >= 10 ? String(Math.round(pct)) : String(Math.round(pct * 10) / 10))

function StatCard({ label, value, note }: { label: string; value: number; note: string }) {
  return (
    <div className="rounded-2xl border border-border bg-white px-4 py-3.5">
      <dt className="text-sm font-medium text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-display text-3xl leading-none font-bold tracking-tight tabular-nums" style={{ color: NAVY }}>
        {value.toLocaleString()}
      </dd>
      <dd className="mt-2 text-xs text-muted-foreground">{note}</dd>
    </div>
  )
}

export default function DelegateTargetsPage() {
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortMode>('code')
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [saveError, setSaveError] = useState<string | null>(null)

  const progress = useQuery({ queryKey: QUERY_KEY, queryFn: fetchDelegateProgress })

  const saveTarget = useMutation({
    mutationFn: ({ zoneId, target }: { zoneId: string; target: number }) => updateZoneDelegateTarget(zoneId, target),
    onSuccess: () => {
      setSaveError(null)
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY })
    },
    onError: (error) => setSaveError(error instanceof Error ? error.message : 'The target could not be saved.'),
  })

  const rows = useMemo(() => progress.data ?? EMPTY_ROWS, [progress.data])
  const totals = useMemo(
    () => ({
      target: rows.reduce((sum, row) => sum + row.target, 0),
      registered: rows.reduce((sum, row) => sum + row.registered, 0),
    }),
    [rows],
  )
  const overallPct = totals.target > 0 ? (totals.registered / totals.target) * 100 : 0

  const visible = useMemo(() => {
    const needle = search.trim().toLowerCase()
    const filtered = needle
      ? rows.filter((row) => row.zone_name.toLowerCase().includes(needle) || (row.zone_id_code ?? '').toLowerCase().includes(needle))
      : rows
    const sorted = [...filtered]
    if (sort === 'target') sorted.sort((a, b) => b.target - a.target)
    else if (sort === 'registered') sorted.sort((a, b) => b.registered - a.registered)
    else if (sort === 'pct') sorted.sort((a, b) => b.pct - a.pct)
    else sorted.sort((a, b) => (a.zone_id_code ?? '').localeCompare(b.zone_id_code ?? ''))
    return sorted
  }, [rows, search, sort])

  function commitTarget(row: DelegateProgressRow) {
    const draft = drafts[row.zone_id]
    if (draft === undefined) return
    const value = Number(draft)
    if (!Number.isInteger(value) || value < 0) {
      setSaveError(`Target for ${row.zone_name} must be a whole number of 0 or more.`)
      setDrafts((prev) => ({ ...prev, [row.zone_id]: String(row.target) }))
      return
    }
    if (value !== row.target) saveTarget.mutate({ zoneId: row.zone_id, target: value })
  }

  return (
    <PageContainer className="grid gap-6 py-6 sm:py-10">
      <header>
        <h1 className="flex items-center gap-2.5 font-display text-2xl font-bold tracking-tight sm:text-3xl" style={{ color: NAVY }}>
          <Target size={26} aria-hidden style={{ color: BLUE }} />
          2027 Delegate Targets
        </h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          International Teens Pastors &amp; Leaders Conference 2027 — delegate target per zone and ministry centre.
          Registered counts update live as delegates register. Click a target value to adjust it.
        </p>
      </header>

      {progress.isError ? (
        <p role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
          The delegate targets could not be loaded.{' '}
          <button type="button" className="font-semibold underline underline-offset-4" onClick={() => void progress.refetch()}>
            Try again
          </button>
        </p>
      ) : null}

      <dl className="grid gap-px overflow-hidden rounded-2xl border border-border bg-border sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total Delegate Target" value={totals.target} note="Across all zones and ministry centres" />
        <StatCard label="Total Registered" value={totals.registered} note="All registrations, all zones" />
        <StatCard label="Remaining" value={Math.max(totals.target - totals.registered, 0)} note="Delegates still to register" />
        <StatCard label="Overall Progress" value={overallPct} note={`${fmtPct(overallPct)}% of the 30,000 target`} />
      </dl>

      {saveError ? (
        <p role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
          {saveError}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <label className="relative min-w-52 flex-1 sm:max-w-xs">
          <Search size={15} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground" />
          <input
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search zones…"
            className="h-10 w-full rounded-full border border-border bg-white pr-4 pl-10 text-sm outline-none placeholder:text-muted-foreground focus:border-primary focus:ring-4 focus:ring-primary/10"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          Sort
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as SortMode)}
            className="h-10 rounded-full border border-border bg-white px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"
          >
            <option value="code">Zone code</option>
            <option value="target">Highest target</option>
            <option value="registered">Most registered</option>
            <option value="pct">Highest progress</option>
          </select>
        </label>
      </div>

      <div className="overflow-hidden rounded-2xl border border-border bg-white">
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Delegate targets by zone, scroll to see all columns">
          <table className="w-full min-w-[52rem] text-left text-sm">
            <caption className="sr-only">2027 delegate target and live registered count per zone</caption>
            <thead className="bg-secondary text-xs text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">Zone</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold whitespace-nowrap">Target</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold whitespace-nowrap">Registered</th>
                <th scope="col" className="px-4 py-3 text-right font-semibold whitespace-nowrap">Remaining</th>
                <th scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">Progress</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {progress.isPending ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">Loading delegate targets…</td>
                </tr>
              ) : visible.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-10 text-center text-muted-foreground">No zones match your search.</td>
                </tr>
              ) : (
                visible.map((row) => (
                  <tr key={row.zone_id} className="align-middle">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="font-semibold" style={{ color: NAVY }}>{row.zone_name}</span>{' '}
                      <span className="text-xs text-muted-foreground">{row.zone_id_code}</span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <input
                        value={drafts[row.zone_id] ?? String(row.target)}
                        onChange={(event) => setDrafts((prev) => ({ ...prev, [row.zone_id]: event.target.value }))}
                        onBlur={() => commitTarget(row)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter') (event.target as HTMLInputElement).blur()
                        }}
                        inputMode="numeric"
                        aria-label={`Delegate target for ${row.zone_name}`}
                        disabled={saveTarget.isPending}
                        className="h-8 w-24 rounded-lg border border-transparent bg-transparent px-2 text-right tabular-nums outline-none transition hover:border-border focus:border-primary focus:bg-white focus:ring-4 focus:ring-primary/10"
                      />
                    </td>
                    <td className="px-4 py-3 text-right font-semibold whitespace-nowrap tabular-nums" style={{ color: NAVY }}>
                      {row.registered.toLocaleString()}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap tabular-nums text-muted-foreground">
                      {row.registered > row.target ? (
                        <span className="font-medium text-emerald-600">+{(row.registered - row.target).toLocaleString()} over</span>
                      ) : (
                        row.remaining.toLocaleString()
                      )}
                    </td>
                    <td className="min-w-44 px-4 py-3 whitespace-nowrap">
                      <span className="flex items-center gap-2">
                        <span
                          role="progressbar"
                          aria-label={`${row.zone_name} progress`}
                          aria-valuemin={0}
                          aria-valuemax={row.target}
                          aria-valuenow={Math.min(row.registered, row.target)}
                          className="h-1.5 w-24 overflow-hidden rounded-full bg-muted"
                        >
                          <span
                            className={cn('block h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none')}
                            style={{ width: `${Math.min(row.pct, 100)}%`, backgroundColor: BLUE }}
                          />
                        </span>
                        <span className="text-xs text-muted-foreground tabular-nums">{fmtPct(row.pct)}%</span>
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </PageContainer>
  )
}
