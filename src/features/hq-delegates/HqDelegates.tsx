import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Download,
  LayoutGrid,
  List,
  Mail,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Undo2,
  Upload,
  X,
} from 'lucide-react'
import { useMemo, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/router/paths'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { reverseRegistrationPayment } from '@/features/allocations/api'
import { COUNTS_QUERY_KEY } from '@/features/dashboard/api'
import { DelegateDetails } from '@/features/delegates/DelegateDetails'
import { DelegatePagination } from '@/features/delegates/DelegatePagination'
import { EditDelegateDialog } from '@/features/delegates/EditDelegateDialog'
import { fetchAllMatching } from '@/features/delegates/export'
import { FilterSelect, popupClass, type Option } from '@/features/delegates/FilterSelect'
import { formatDateTime } from '@/features/delegates/format'
import {
  fetchParticipants,
  type ParticipantFilters,
  type ParticipantRow,
} from '@/features/participants/api'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { useAuth } from '@/lib/auth-context'
import { cn } from '@/lib/utils'
import { downloadHqDelegates } from './hqExport'
import {
  ZONE_OPTIONS_KEY,
  fetchZoneOptions,
  mainFilters,
  moreFilters,
  noFilters,
  sortOptions,
  staticFilterOptions,
  type FilterKey,
  type Filters,
} from './hqFilters'
import { HqDelegateList } from './HqDelegateList'
import { HqDelegateStats } from './HqDelegateStats'
import { ReversePaymentDialog } from './ReversePaymentDialog'
import { SendKingsPassReminderDialog } from './SendKingsPassReminderDialog'
import { sendKingsPassReminder } from './sendKingsPassReminder'

const linkButton =
  'inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

const wideQuery = '(min-width: 1280px)'

function useIsWide() {
  return useSyncExternalStore(
    (notify) => {
      const media = window.matchMedia(wideQuery)
      media.addEventListener('change', notify)
      return () => media.removeEventListener('change', notify)
    },
    () => window.matchMedia(wideQuery).matches,
  )
}

type FailedReminder = {
  id: string
  error: string
}

export function HqDelegates() {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const wide = useIsWide()

  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Filters>(noFilters)
  const [sort, setSort] = useState<ParticipantFilters['sort']>('newest')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const [view, setView] = useState<'list' | 'grid'>('list')

  const [selected, setSelected] = useState<ReadonlyMap<string, ParticipantRow>>(
    new Map(),
  )
  const [active, setActive] = useState<ParticipantRow | null>(null)
  const [tab, setTab] = useState('overview')

  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState(false)

  const [reversing, setReversing] = useState<ParticipantRow | null>(null)

  const [reminderOpen, setReminderOpen] = useState(false)
  const [reminderError, setReminderError] = useState<string | null>(null)
  const [reminderDone, setReminderDone] = useState<{
    sent: number
    failed: number
  } | null>(null)

  const [failedReminders, setFailedReminders] = useState<FailedReminder[]>([])
  const [selectedFailedIds, setSelectedFailedIds] = useState<Set<string>>(
    new Set(),
  )

  const [activeTab, setActiveTab] = useState<'delegates' | 'failed'>('delegates')
  const [editDesignationRow, setEditDesignationRow] = useState<ParticipantRow | null>(null)

  const debouncedSearch = useDebouncedValue(search)

  const zones = useQuery({
    queryKey: ZONE_OPTIONS_KEY,
    queryFn: fetchZoneOptions,
  })

  const zoneOptions = useMemo<Option[]>(
    () => [
      { value: 'all', label: 'All zones' },
      ...(zones.data ?? []).map((zone) => ({
        value: zone.id,
        label: zone.name,
      })),
    ],
    [zones.data],
  )

  const optionsFor = (key: FilterKey) =>
    key === 'zone'
      ? { name: 'Zone', options: zoneOptions }
      : staticFilterOptions[key]

  const query: ParticipantFilters = {
    ...filters,
    search: debouncedSearch,
    sort,
    page,
    pageSize,
  }

  const list = useQuery({
    queryKey: ['participants', query],
    queryFn: () => fetchParticipants(query),
    placeholderData: keepPreviousData,
  })

  const rows = list.data?.rows ?? []
  const total = list.data?.total ?? 0

  const current = active
    ? rows.find((row) => row.id === active.id) ?? active
    : null

  const activeFilters = (Object.keys(filters) as FilterKey[]).filter(
    (key) => filters[key] !== 'all',
  )

  const filtered = activeFilters.length > 0 || search.trim() !== ''

  const eligibleSelected = [...selected.values()].filter(
    (row) => row.designation !== 'Zonal Manager',
  )

  const skippedSelected = selected.size - eligibleSelected.length

  const allFailedSelected =
    failedReminders.length > 0 &&
    failedReminders.every((item) => selectedFailedIds.has(item.id))

  if (
    list.data &&
    !list.isPlaceholderData &&
    page > 0 &&
    page * pageSize >= list.data.total
  ) {
    setPage(Math.max(Math.ceil(list.data.total / pageSize) - 1, 0))
  }

  const reverse = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => {
      if (!profile?.id) {
        throw new Error('Your administrator session is unavailable.')
      }

      return reverseRegistrationPayment(profile.id, id, reason)
    },

    onSuccess: async () => {
      setReversing(null)

      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['participants'] }),
        queryClient.invalidateQueries({ queryKey: ['zone-allocations'] }),
        queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
      ])
    },
  })

  const sendReminder = useMutation({
    mutationFn: () =>
      sendKingsPassReminder(eligibleSelected.map((row) => row.id)),

    onSuccess: (data) => {
      setReminderDone({
        sent: data.sent,
        failed: data.failed,
      })

      setReminderOpen(false)
      setReminderError(null)

      const failed = (data.results || [])
        .filter((result) => result.status === 'failed')
        .map((result) => ({
          id: result.registration_id,
          error: result.error || 'Unknown error',
        }))

      setFailedReminders(failed)
      setSelectedFailedIds(new Set())

      if (failed.length > 0) {
        setActiveTab('failed')
      }
    },

    onError: async (err) => {
      const message =
        err instanceof Error
          ? err.message
          : 'Failed to send reminders.'

      setReminderError(message)

      const context = (err as { context?: Response }).context

      let failed: FailedReminder[] = []

      if (context && typeof context.json === 'function') {
        try {
          const payload = (await context.json()) as {
            results?: Array<{
              registration_id: string
              status: string
              error?: string
            }>
          }

          failed = (payload.results ?? [])
            .filter((result) => result.status === 'failed')
            .map((result) => ({
              id: result.registration_id,
              error: result.error || message,
            }))
        } catch {
          // Use the selected delegates as fallback below.
        }
      }

      if (failed.length === 0) {
        failed = eligibleSelected.map((row) => ({
          id: row.id,
          error: message,
        }))
      }

      setFailedReminders((previous) => {
        const merged = new Map(
          previous.map((item) => [item.id, item]),
        )

        for (const item of failed) {
          merged.set(item.id, item)
        }

        return [...merged.values()]
      })

      setSelectedFailedIds(new Set(failed.map((item) => item.id)))

      setReminderDone({
        sent: 0,
        failed: failed.length,
      })

      setActiveTab('failed')
    },
  })

  const retryReminder = useMutation({
    mutationFn: (ids: string[]) => sendKingsPassReminder(ids),

    onSuccess: (data, attemptedIds) => {
      setReminderDone({
        sent: data.sent,
        failed: data.failed,
      })

      const attempted = new Set(attemptedIds)

      const newFailed = (data.results || [])
        .filter((result) => result.status === 'failed')
        .map((result) => ({
          id: result.registration_id,
          error: result.error || 'Unknown error',
        }))

      setFailedReminders((previous) => {
        const remaining = previous.filter(
          (item) => !attempted.has(item.id),
        )

        const merged = new Map(
          remaining.map((item) => [item.id, item]),
        )

        for (const item of newFailed) {
          merged.set(item.id, item)
        }

        return [...merged.values()]
      })

      setSelectedFailedIds(new Set())
      setReminderError(null)
      setActiveTab('failed')
    },

    onError: (err) => {
      setReminderError(
        err instanceof Error
          ? err.message
          : 'Failed to retry reminders.',
      )
    },
  })

  function reset() {
    setPage(0)
  }

  function setFilter(key: FilterKey, value: string) {
    setFilters(
      (previous) => ({ ...previous, [key]: value }) as Filters,
    )
    reset()
  }

  function clearAll() {
    setSearch('')
    setFilters(noFilters)
    reset()
    setSelected(new Map())
  }

  function toggle(changed: ParticipantRow[], checked: boolean) {
    setSelected((previous) => {
      const next = new Map(previous)

      for (const row of changed) {
        if (checked) {
          next.set(row.id, row)
        } else {
          next.delete(row.id)
        }
      }

      return next
    })
  }

  async function selectAll() {
    const all = await fetchAllMatching({
      ...query,
      page: 0,
      pageSize: total,
    })

    setSelected(new Map(all.map((row) => [row.id, row])))
  }

  function open(row: ParticipantRow) {
    setActive(row)
    setTab('overview')
  }

  function askReverse(row: ParticipantRow) {
    reverse.reset()
    setReversing(row)
  }

  function openReminderDialog() {
    sendReminder.reset()
    setReminderError(null)
    setReminderDone(null)
    setReminderOpen(true)
  }

  function confirmReminder() {
    setReminderError(null)
    sendReminder.mutate()
  }

  function toggleFailedSelection(id: string, checked: boolean) {
    setSelectedFailedIds((previous) => {
      const next = new Set(previous)

      if (checked) {
        next.add(id)
      } else {
        next.delete(id)
      }

      return next
    })
  }

  function selectAllFailed() {
    setSelectedFailedIds(
      new Set(failedReminders.map((item) => item.id)),
    )
  }

  function clearFailedSelection() {
    setSelectedFailedIds(new Set())
  }

  function retrySelectedFailed() {
    const ids = failedReminders
      .filter((item) => selectedFailedIds.has(item.id))
      .map((item) => item.id)

    if (ids.length === 0) return

    setReminderError(null)
    retryReminder.mutate(ids)
  }

  function retrySingleFailed(id: string) {
    setReminderError(null)
    retryReminder.mutate([id])
  }

  async function runExport(
    load: () => Promise<ParticipantRow[]>,
    name: string,
  ) {
    setExporting(true)
    setExportError(false)

    try {
      await downloadHqDelegates(await load(), name)
    } catch {
      setExportError(true)
    } finally {
      setExporting(false)
    }
  }

  const refresh = () =>
    void Promise.all([
      queryClient.invalidateQueries({ queryKey: ['participants'] }),
      queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
      queryClient.invalidateQueries({ queryKey: ZONE_OPTIONS_KEY }),
    ])

  const filterSelect = (key: FilterKey, className?: string) => (
    <FilterSelect
      key={key}
      label={optionsFor(key).name}
      value={filters[key]}
      options={optionsFor(key).options}
      onChange={(value) => setFilter(key, value)}
      className={cn(key === 'zone' && 'max-w-52', className)}
    />
  )

  const details = current ? (
    <div className="grid gap-4">
      <DelegateDetails
        key={current.id}
        row={current}
        tab={tab}
        onTabChange={setTab}
      />

      {current.payment_status === 'paid' ? (
        <section className="grid gap-2 border-t border-border pt-4">
          <h3 className="text-sm font-semibold">HQ actions</h3>

          <p className="text-xs text-muted-foreground">
            Reversing sends this delegate back to unpaid and frees the zone space.
          </p>

          <Button
            variant="outline"
            className="w-fit rounded-full text-destructive"
            onClick={() => askReverse(current)}
          >
            <Undo2 aria-hidden />
            Reverse payment
          </Button>
        </section>
      ) : null}
    </div>
  ) : null

  return (
    <div
      className={cn(
        'grid grid-cols-[minmax(0,1fr)] items-start gap-5',
        wide && current && 'grid-cols-[minmax(0,1fr)_20rem]',
      )}
    >
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold sm:text-3xl">
                Delegates
              </h1>

              <p className="text-sm text-muted-foreground">
                Review and manage every delegate registered across all zones.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {list.dataUpdatedAt ? (
              <span>
                Last updated:{' '}
                {formatDateTime(
                  new Date(list.dataUpdatedAt).toISOString(),
                )}
              </span>
            ) : null}

            <Button
              variant="outline"
              size="icon"
              onClick={refresh}
              disabled={list.isFetching}
              aria-label="Refresh delegates"
              className="rounded-full"
            >
              <RefreshCw
                aria-hidden
                className={cn(
                  list.isFetching &&
                    'animate-spin motion-reduce:animate-none',
                )}
              />
            </Button>
          </div>
        </header>

        <HqDelegateStats />

        {/* Reminder actions */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            className="h-10 rounded-full border-blue-200 bg-blue-50 px-4 text-blue-700 hover:bg-blue-100 hover:text-blue-800 disabled:opacity-50"
            onClick={openReminderDialog}
            disabled={selected.size === 0}
            title={
              selected.size === 0
                ? 'Select delegates first'
                : `Send KingsPass reminder to ${eligibleSelected.length} delegates`
            }
          >
            <Mail aria-hidden className="size-4" />
            {selected.size > 0
              ? `Send Reminder (${selected.size})`
              : 'Send Reminder'}
          </Button>

          <Button
            variant={activeTab === 'failed' ? 'secondary' : 'outline'}
            className={cn(
              'h-10 rounded-full px-4',
              failedReminders.length > 0 &&
                'border-rose-200 text-rose-700 hover:bg-rose-50',
            )}
            onClick={() =>
              setActiveTab((previous) =>
                previous === 'failed' ? 'delegates' : 'failed',
              )
            }
          >
            <Mail aria-hidden className="size-4" />
            Failed ({failedReminders.length})
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button
                  variant="outline"
                  disabled={exporting}
                  className="h-10 rounded-full px-4"
                />
              }
            >
              <Download aria-hidden />
              {exporting ? 'Exporting…' : 'Export delegate list'}
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="start"
              className={`w-56 ${popupClass}`}
            >
              <DropdownMenuItem
                onClick={() =>
                  void runExport(
                    () => fetchAllMatching(query),
                    'hq-delegates',
                  )
                }
              >
                {filtered
                  ? 'Delegates matching filters'
                  : 'All delegates'}
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() =>
                  void runExport(
                    () =>
                      fetchAllMatching({
                        ...query,
                        ...noFilters,
                        search: '',
                        payment: 'paid',
                        status: 'registered',
                        sort: 'name',
                      }),
                    'hq-paid-delegates',
                  )
                }
              >
                Paid delegates only
              </DropdownMenuItem>

              <DropdownMenuItem
                disabled={selected.size === 0}
                onClick={() =>
                  void runExport(
                    async () => [...selected.values()],
                    'hq-selected-delegates',
                  )
                }
              >
                Selected ({selected.size})
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>

          <Link
            to={paths.admin.imports}
            className={cn(
              linkButton,
              'border border-border bg-white hover:bg-muted',
            )}
          >
            <Upload aria-hidden className="size-4" />
            Import delegates
          </Link>
        </div>

        {exportError ? (
          <p role="alert" className="text-sm text-destructive">
            The export failed. Please try again.
          </p>
        ) : null}

        {reminderDone ? (
          <p
            role="status"
            className="text-sm text-green-700"
          >
            Reminder results: {reminderDone.sent} sent
            {reminderDone.failed > 0
              ? ` · ${reminderDone.failed} failed`
              : ''}
          </p>
        ) : null}

        {reminderError ? (
          <p role="alert" className="text-sm text-destructive">
            {reminderError}
          </p>
        ) : null}

        {/* Failed reminders */}
        {activeTab === 'failed' ? (
          <section className="rounded-2xl border border-rose-200 bg-white p-4">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  Failed Reminders ({failedReminders.length})
                </h2>

                <p className="mt-1 text-sm text-muted-foreground">
                  Select delegates whose reminder emails need to be retried.
                </p>
              </div>

              {failedReminders.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={selectAllFailed}
                  >
                    Select All
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearFailedSelection}
                  >
                    Deselect All
                  </Button>
                </div>
              ) : null}
            </div>

            {failedReminders.length === 0 ? (
              <div className="py-12 text-center">
                <p className="font-medium text-foreground">
                  No failed reminders
                </p>

                <p className="mt-1 text-sm text-muted-foreground">
                  Delegates whose reminder emails fail will appear here.
                </p>
              </div>
            ) : (
              <>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
                  <p className="text-sm text-muted-foreground">
                    {selectedFailedIds.size} of {failedReminders.length} selected
                  </p>

                  <Button
                    size="sm"
                    disabled={
                      selectedFailedIds.size === 0 ||
                      retryReminder.isPending
                    }
                    onClick={retrySelectedFailed}
                  >
                    {retryReminder.isPending
                      ? 'Retrying…'
                      : `Retry Selected (${selectedFailedIds.size})`}
                  </Button>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                        <th className="w-12 px-3 py-3">
                          <input
                            type="checkbox"
                            aria-label="Select all failed reminders"
                            checked={allFailedSelected}
                            onChange={(event) => {
                              if (event.target.checked) {
                                selectAllFailed()
                              } else {
                                clearFailedSelection()
                              }
                            }}
                          />
                        </th>

                        <th className="px-3 py-3">Delegate</th>
                        <th className="px-3 py-3">Error</th>
                        <th className="px-3 py-3 text-right">Action</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-border">
                      {failedReminders.map((failed) => {
                        const row =
                          selected.get(failed.id) ??
                          rows.find((item) => item.id === failed.id)

                        return (
                          <tr key={failed.id}>
                            <td className="px-3 py-3">
                              <input
                                type="checkbox"
                                aria-label={`Select ${
                                  row
                                    ? `${row.first_name} ${row.surname}`
                                    : failed.id
                                }`}
                                checked={selectedFailedIds.has(failed.id)}
                                onChange={(event) =>
                                  toggleFailedSelection(
                                    failed.id,
                                    event.target.checked,
                                  )
                                }
                              />
                            </td>

                            <td className="px-3 py-3">
                              <p className="font-medium text-foreground">
                                {row
                                  ? `${row.first_name} ${row.surname}`
                                  : failed.id}
                              </p>

                              {row?.email ? (
                                <p className="text-xs text-muted-foreground">
                                  {row.email}
                                </p>
                              ) : null}
                            </td>

                            <td className="max-w-sm px-3 py-3 text-rose-600">
                              {failed.error}
                            </td>

                            <td className="px-3 py-3 text-right">
                              <Button
                                variant="outline"
                                size="sm"
                                disabled={retryReminder.isPending}
                                onClick={() =>
                                  retrySingleFailed(failed.id)
                                }
                              >
                                Retry
                              </Button>
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </section>
        ) : null}

        {/* Delegate filters */}
        {activeTab === 'delegates' ? (
          <>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative min-w-56 flex-1">
                <Search
                  aria-hidden
                  className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
                />

                <Input
                  type="search"
                  aria-label="Search delegates"
                  placeholder="Search by name, phone, email or country…"
                  value={search}
                  onChange={(event) => {
                    setSearch(event.target.value)
                    reset()
                  }}
                  className="h-9 rounded-full pl-9"
                />
              </div>

              {mainFilters.map((key) => filterSelect(key))}

              <Popover>
                <PopoverTrigger
                  render={
                    <Button
                      variant="outline"
                      className="h-9 rounded-full"
                    />
                  }
                >
                  <SlidersHorizontal aria-hidden />
                  More filters
                </PopoverTrigger>

                <PopoverContent
                  align="end"
                  className={`grid w-64 gap-2 ${popupClass}`}
                >
                  {moreFilters.map((key) =>
                    filterSelect(key, 'w-full'),
                  )}
                </PopoverContent>
              </Popover>
            </div>

            {activeFilters.length > 0 ? (
              <div className="flex flex-wrap items-center gap-2">
                {activeFilters.map((key) => {
                  const label =
                    optionsFor(key).options.find(
                      (option) => option.value === filters[key],
                    )?.label ?? 'Zone'

                  return (
                    <Button
                      key={key}
                      variant="secondary"
                      size="sm"
                      className="rounded-full"
                      onClick={() => setFilter(key, 'all')}
                      aria-label={`Remove filter: ${label}`}
                    >
                      {label}
                      <X aria-hidden />
                    </Button>
                  )
                })}

                <Button
                  variant="link"
                  size="sm"
                  onClick={clearAll}
                >
                  Clear all
                </Button>
              </div>
            ) : null}

            <section
              aria-busy={list.isFetching}
              className={cn(
                'min-w-0 overflow-hidden rounded-2xl border border-border bg-white transition-opacity',
                list.isPlaceholderData && 'opacity-60',
              )}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
                <h2 className="font-semibold">
                  Delegate Records
                  {selected.size > 0 ? (
                    <span className="ml-2 text-sm font-normal text-muted-foreground">
                      {selected.size} selected
                    </span>
                  ) : null}
                </h2>

                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  Sort by

                  <FilterSelect
                    label="Sort by"
                    value={sort}
                    options={sortOptions}
                    onChange={(value) => {
                      setSort(value as ParticipantFilters['sort'])
                      setPage(0)
                    }}
                  />

                  <Button
                    variant={view === 'list' ? 'secondary' : 'ghost'}
                    size="icon"
                    onClick={() => setView('list')}
                    aria-pressed={view === 'list'}
                    aria-label="List view"
                  >
                    <List aria-hidden />
                  </Button>

                  <Button
                    variant={view === 'grid' ? 'secondary' : 'ghost'}
                    size="icon"
                    onClick={() => setView('grid')}
                    aria-pressed={view === 'grid'}
                    aria-label="Grid view"
                  >
                    <LayoutGrid aria-hidden />
                  </Button>
                </div>
              </div>

              {list.isError ? (
                <p role="alert" className="p-5 text-sm text-destructive">
                  The delegates could not be loaded.{' '}
                  <button
                    type="button"
                    className="font-semibold underline"
                    onClick={() => void list.refetch()}
                  >
                    Try again
                  </button>
                </p>
              ) : null}

              {list.isPending ? (
                <div
                  role="status"
                  aria-label="Loading delegates"
                  className="grid gap-2 p-4"
                >
                  {Array.from({ length: 6 }, (_, index) => (
                    <Skeleton key={index} className="h-12" />
                  ))}
                </div>
              ) : null}

              {list.data && rows.length === 0 ? (
                <div className="grid justify-items-center gap-3 px-6 py-14 text-center">
                  <p className="font-semibold">
                    {filtered ? 'No delegates found' : 'No delegates yet'}
                  </p>

                  <p className="max-w-sm text-sm text-muted-foreground">
                    {filtered
                      ? 'Nothing matches your search or filters.'
                      : 'Delegates who register in any zone will show up here.'}
                  </p>

                  {filtered ? (
                    <Button
                      variant="outline"
                      onClick={clearAll}
                    >
                      Clear filters
                    </Button>
                  ) : null}
                </div>
              ) : null}

              {rows.length > 0 ? (
                <HqDelegateList
                  rows={rows}
                  total={total}
                  view={view}
                  selected={selected}
                  activeId={current?.id ?? null}
                  onToggle={toggle}
                  onSelectAll={() => void selectAll()}
                  onClearAll={() => setSelected(new Map())}
                  onOpen={open}
                  onReverse={askReverse}
                  onEditDesignation={setEditDesignationRow}
                />
              ) : null}

              {total > 0 ? (
                <DelegatePagination
                  page={page}
                  pageSize={pageSize}
                  total={total}
                  onPage={setPage}
                  onPageSize={(size) => {
                    setPageSize(size)
                    setPage(0)
                  }}
                />
              ) : null}
            </section>
          </>
        ) : null}
      </div>

      {wide && current ? (
        <aside
          aria-label="Delegate details"
          className="sticky top-4 max-h-[calc(100svh-2rem)] overflow-y-auto rounded-2xl border border-border bg-white p-4"
        >
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Delegate Details</h2>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setActive(null)}
              aria-label="Close details"
            >
              <X aria-hidden />
            </Button>
          </div>

          {details}
        </aside>
      ) : null}

      <Sheet
        open={!wide && current !== null}
        onOpenChange={(isOpen) =>
          isOpen ? undefined : setActive(null)
        }
      >
        <SheetContent
          side="right"
          className={`z-60 w-full overflow-y-auto sm:max-w-md ${popupClass}`}
        >
          <SheetHeader>
            <SheetTitle>Delegate Details</SheetTitle>
          </SheetHeader>

          <div className="px-4 pb-8">{details}</div>
        </SheetContent>
      </Sheet>

      <ReversePaymentDialog
        row={reversing}
        pending={reverse.isPending}
        error={
          reverse.isError
            ? reverse.error instanceof Error
              ? reverse.error.message
              : 'The payment could not be reversed. Please try again.'
            : null
        }
        onConfirm={(reason) =>
          reversing && reverse.mutate({
            id: reversing.id,
            reason,
          })
        }
        onClose={() => setReversing(null)}
      />

      <SendKingsPassReminderDialog
        open={reminderOpen}
        eligibleCount={eligibleSelected.length}
        skippedCount={skippedSelected}
        pending={sendReminder.isPending}
        error={reminderError}
        onConfirm={confirmReminder}
        onRequestClose={() => {
          if (!sendReminder.isPending) {
            setReminderOpen(false)
            setReminderError(null)
          }
        }}
      />

      {editDesignationRow ? (
        <EditDelegateDialog
          row={editDesignationRow}
          canEditDesignation={true}
          onRequestClose={() => setEditDesignationRow(null)}
          onSaved={() => {
            setEditDesignationRow(null)
            void list.refetch()
          }}
        />
      ) : null}
    </div>
  )
}