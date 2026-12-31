import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, LayoutGrid, List, Plus, RefreshCw, Search, SlidersHorizontal, Upload, X } from 'lucide-react'
import { useEffect, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/router/paths'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Input } from '@/components/ui/input'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { COUNTS_QUERY_KEY } from '@/features/dashboard/api'
import { fetchParticipants, type ParticipantFilters, type ParticipantRow } from '@/features/participants/api'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/lib/auth-context'
import { cn } from '@/lib/utils'
import { DESIGNATIONS } from '@/types/domain'
import { DelegateDetails } from './DelegateDetails'
import { DelegateList } from './DelegateList'
import { EditDelegateDialog } from './EditDelegateDialog'
import { DelegatePagination } from './DelegatePagination'
import { DelegateStats } from './DelegateStats'
import { downloadDelegates, fetchAllMatching } from './export'
import { FilterSelect, popupClass, type Option } from './FilterSelect'
import { formatDateTime } from './format'

type FilterKey = 'payment' | 'status' | 'designation' | 'source' | 'qr' | 'toolsPass' | 'kingspass'
type Filters = Pick<ParticipantFilters, FilterKey>

const noFilters: Filters = { payment: 'all', status: 'all', designation: 'all', source: 'all', qr: 'all', toolsPass: 'all', kingspass: 'all' }

const options = (all: string, ...pairs: [string, string][]): Option[] => [
  { value: 'all', label: all },
  ...pairs.map(([value, label]) => ({ value, label })),
]

const filterOptions: Record<FilterKey, { name: string; options: Option[] }> = {
  payment: { name: 'Payment', options: options('All payments', ['paid', 'Paid'], ['unpaid', 'Unpaid'], ['refunded', 'Refunded']) },
  status: { name: 'Registration', options: options('All registrations', ['registered', 'Registered'], ['pending', 'Pending'], ['cancelled', 'Cancelled']) },
  designation: { name: 'Designation', options: options('All designations', ...DESIGNATIONS.map((d): [string, string] => [d, d])) },
  source: { name: 'Source', options: options('All sources', ['public', 'Registration link'], ['zone_ui', 'Website / UI'], ['zone_bulk_upload', 'Bulk upload']) },
  qr: { name: 'QR code', options: options('All QR codes', ['issued', 'QR issued'], ['pending', 'QR pending']) },
  toolsPass: { name: 'Activation', options: options('All activations', ['pending', 'Pending approval'], ['approved', 'Approved'], ['activated', 'Activated'], ['failed', 'Failed']) },
  kingspass: { name: 'KingsPass', options: options('All KingsPass', ['not_exported', 'Not exported'], ['pending', 'Exported'], ['success', 'Success']) },
}

const mainFilters: FilterKey[] = ['payment', 'status', 'designation']
const moreFilters: FilterKey[] = ['source', 'qr', 'toolsPass', 'kingspass']
const sortOptions: Option[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'name', label: 'Surname' },
]

const linkButton = 'inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

/** The details panel docks beside the list on wide screens and slides over it on smaller ones. */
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

export function ZoneDelegates() {
  const queryClient = useQueryClient()
  const { profile } = useAuth()
  const zoneId = profile?.zone_id ?? null
  const wide = useIsWide()
  const [search, setSearch] = useState('')
  const [filters, setFilters] = useState<Filters>(noFilters)
  const [sort, setSort] = useState<ParticipantFilters['sort']>('newest')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(10)
  const [view, setView] = useState<'list' | 'grid'>('list')
  const [selected, setSelected] = useState<ReadonlyMap<string, ParticipantRow>>(new Map())
  const [active, setActive] = useState<ParticipantRow | null>(null)
  const [editRow, setEditRow] = useState<ParticipantRow | null>(null)
  const [tab, setTab] = useState('overview')
  const [exporting, setExporting] = useState(false)
  const [exportError, setExportError] = useState(false)
  const debouncedSearch = useDebouncedValue(search)

  const query: ParticipantFilters = { ...filters, search: debouncedSearch, zone: 'all', sort, page, pageSize }
  const list = useQuery({ queryKey: ['participants', query], queryFn: () => fetchParticipants(query), placeholderData: keepPreviousData })

  // Real-time: when a payment is confirmed (payment_status changes to 'paid'), refresh the delegate list so delegates immediately show as Paid.
  useEffect(() => {
    if (!zoneId) return
    const channel = supabase.channel('zone-delegates-payment-realtime')
    channel
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'registrations', filter: `zone_id=eq.${zoneId}` },
        () => {
          void queryClient.invalidateQueries({ queryKey: ['participants'] })
          void queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY })
        },
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [zoneId, queryClient])

  const rows = list.data?.rows ?? []
  const total = list.data?.total ?? 0
  // Keep the open panel in step with refreshed data
  const current = active ? (rows.find((row) => row.id === active.id) ?? active) : null
  const activeFilters = (Object.keys(filters) as FilterKey[]).filter((key) => filters[key] !== 'all')
  const filtered = activeFilters.length > 0 || search.trim() !== ''

  // If rows disappear (live updates), don't leave the user on a page that no longer exists.
  // This adjusts state during render, guarded by the condition, so React re-renders straight away
  // instead of running an effect first.
  if (list.data && !list.isPlaceholderData && page > 0 && page * pageSize >= list.data.total) {
    setPage(Math.max(Math.ceil(list.data.total / pageSize) - 1, 0))
  }

  /** Any change to what is listed goes back to page one and drops the selection. */
  function reset() {
    setPage(0)
    setSelected(new Map())
  }
  function setFilter(key: FilterKey, value: string) {
    setFilters((previous) => ({ ...previous, [key]: value }) as Filters)
    reset()
  }
  function clearAll() {
    setSearch('')
    setFilters(noFilters)
    reset()
  }
  function toggle(changed: ParticipantRow[], checked: boolean) {
    setSelected((previous) => {
      const next = new Map(previous)
      for (const row of changed) {
        if (checked) next.set(row.id, row)
        else next.delete(row.id)
      }
      return next
    })
  }
  function open(row: ParticipantRow) {
    setActive(row)
    setTab('overview')
  }
  async function runExport(load: () => Promise<ParticipantRow[]>, name: string) {
    setExporting(true)
    setExportError(false)
    try {
      await downloadDelegates(await load(), name)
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
    ])

  const filterSelect = (key: FilterKey, className?: string) => (
    <FilterSelect key={key} label={filterOptions[key].name} value={filters[key]} options={filterOptions[key].options} onChange={(value) => setFilter(key, value)} className={className} />
  )

  const details = current ? <DelegateDetails key={current.id} row={current} tab={tab} onTabChange={setTab} /> : null

  return (
    <div className={cn('grid grid-cols-[minmax(0,1fr)] items-start gap-5', wide && current && 'grid-cols-[minmax(0,1fr)_20rem]')}>
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-4">
            <div>
              <h1 className="text-2xl font-bold sm:text-3xl">Delegates</h1>
              <p className="text-sm text-muted-foreground">Manage all delegates registered under your zone.</p>
            </div>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            {list.dataUpdatedAt ? <span>Last updated: {formatDateTime(new Date(list.dataUpdatedAt).toISOString())}</span> : null}
            <Button variant="outline" size="icon" onClick={refresh} disabled={list.isFetching} aria-label="Refresh delegates" className="rounded-full">
              <RefreshCw aria-hidden className={cn(list.isFetching && 'animate-spin motion-reduce:animate-none')} />
            </Button>
          </div>
        </header>

        <DelegateStats />

        <div className="flex flex-wrap gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger render={<Button variant="outline" disabled={exporting} className="h-10 rounded-full px-4" />}>
              <Download aria-hidden /> {exporting ? 'Exporting…' : 'Export delegate list'}
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start" className={`w-56 ${popupClass}`}>
              <DropdownMenuItem onClick={() => void runExport(() => fetchAllMatching(query), 'zone-delegates')}>
                {filtered ? 'Delegates matching filters' : 'All delegates'}
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={() => void runExport(() => fetchAllMatching({ ...query, ...noFilters, search: '', payment: 'paid', status: 'registered', sort: 'name' }), 'zone-paid-delegates')}
              >
                Paid delegates only
              </DropdownMenuItem>
              <DropdownMenuItem disabled={selected.size === 0} onClick={() => void runExport(async () => [...selected.values()], 'zone-selected-delegates')}>
                Selected ({selected.size})
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <Link to={paths.zone.bulkUpload} className={cn(linkButton, 'border border-border bg-white hover:bg-muted')}>
            <Upload aria-hidden className="size-4" /> Bulk Upload
          </Link>
          <Link to={paths.zone.addDelegate} className={cn(linkButton, 'bg-primary text-primary-foreground hover:bg-primary/90')}>
            <Plus aria-hidden className="size-4" /> Add Delegate
          </Link>
        </div>
        {exportError ? <p role="alert" className="text-sm text-destructive">The export failed. Please try again.</p> : null}

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              type="search"
              aria-label="Search delegates"
              placeholder="Search by name, phone or email…"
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
            <PopoverTrigger render={<Button variant="outline" className="h-9 rounded-full" />}>
              <SlidersHorizontal aria-hidden /> More filters
            </PopoverTrigger>
            <PopoverContent align="end" className={`grid w-64 gap-2 ${popupClass}`}>
              {moreFilters.map((key) => filterSelect(key, 'w-full'))}
            </PopoverContent>
          </Popover>
        </div>

        {activeFilters.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            {activeFilters.map((key) => {
              const label = filterOptions[key].options.find((option) => option.value === filters[key])?.label
              return (
                <Button key={key} variant="secondary" size="sm" className="rounded-full" onClick={() => setFilter(key, 'all')} aria-label={`Remove filter: ${label}`}>
                  {label} <X aria-hidden />
                </Button>
              )
            })}
            <Button variant="link" size="sm" onClick={clearAll}>
              Clear all
            </Button>
          </div>
        ) : null}

        <section aria-busy={list.isFetching} className={cn('min-w-0 overflow-hidden rounded-2xl border border-border bg-white transition-opacity', list.isPlaceholderData && 'opacity-60')}>
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3">
            <h2 className="font-semibold">
              Delegate Records
              {selected.size > 0 ? <span className="ml-2 text-sm font-normal text-muted-foreground">{selected.size} selected</span> : null}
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
              <Button variant={view === 'list' ? 'secondary' : 'ghost'} size="icon" onClick={() => setView('list')} aria-pressed={view === 'list'} aria-label="List view">
                <List aria-hidden />
              </Button>
              <Button variant={view === 'grid' ? 'secondary' : 'ghost'} size="icon" onClick={() => setView('grid')} aria-pressed={view === 'grid'} aria-label="Grid view">
                <LayoutGrid aria-hidden />
              </Button>
            </div>
          </div>

          {list.isError ? (
            <p role="alert" className="p-5 text-sm text-destructive">
              The delegates could not be loaded.{' '}
              <button type="button" className="font-semibold underline" onClick={() => void list.refetch()}>
                Try again
              </button>
            </p>
          ) : null}
          {list.isPending ? (
            <div role="status" aria-label="Loading delegates" className="grid gap-2 p-4">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-12" />
              ))}
            </div>
          ) : null}
          {list.data && rows.length === 0 ? (
            <div className="grid justify-items-center gap-3 px-6 py-14 text-center">
              <p className="font-semibold">{filtered ? 'No delegates found' : 'No delegates yet'}</p>
              <p className="max-w-sm text-sm text-muted-foreground">
                {filtered ? 'Nothing matches your search or filters.' : 'Delegates who register in your zone will show up here.'}
              </p>
              {filtered ? (
                <Button variant="outline" onClick={clearAll}>
                  Clear filters
                </Button>
              ) : null}
            </div>
          ) : null}
          {rows.length > 0 ? <DelegateList rows={rows} view={view} selected={selected} activeId={current?.id ?? null} onToggle={toggle} onOpen={open} onEdit={setEditRow} /> : null}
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
      </div>

      {wide && current ? (
        <aside aria-label="Delegate details" className="sticky top-18 max-h-[calc(100svh-5.5rem)] overflow-y-auto rounded-2xl border border-border bg-white p-4">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="font-semibold">Delegate Details</h2>
            <Button variant="ghost" size="icon" onClick={() => setActive(null)} aria-label="Close details">
              <X aria-hidden />
            </Button>
          </div>
          {details}
        </aside>
      ) : null}

      <Sheet open={!wide && current !== null} onOpenChange={(isOpen) => (isOpen ? undefined : setActive(null))}>
        {/* z-60 sits above the phone tab bar */}
        <SheetContent side="right" className={`z-60 w-full overflow-y-auto sm:max-w-md ${popupClass}`}>
          <SheetHeader>
            <SheetTitle>Delegate Details</SheetTitle>
          </SheetHeader>
          <div className="px-4 pb-8">{details}</div>
        </SheetContent>
      </Sheet>

      {editRow ? (
        <EditDelegateDialog

          row={editRow}
          canEditDesignation={false}
          onRequestClose={() => setEditRow(null)}
          onSaved={() => void refresh()}
        />
      ) : null}
    </div>
  )
}
