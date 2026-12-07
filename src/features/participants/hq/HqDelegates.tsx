import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Copy, Download, FileDown, Undo2 } from 'lucide-react'
import { useMemo, useState } from 'react'

import { fetchHqSummary } from '@/features/dashboard/hq/hqApi'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { supabase } from '@/lib/supabase'
import type { ParticipantRow } from '../api'
import { fetchAllDelegates, fetchDelegates, fetchKingspassCount, fetchPendingVerification, type DelegateFilters } from '../delegatesApi'
import type { MenuAction } from './ActionMenu'
import { DelegateDetailsDialog } from './DelegateDetailsDialog'
import { DelegatesFilters } from './DelegatesFilters'
import { EMPTY_FILTERS, hasAnyFilter, type FilterState } from './filterState'
import { DelegatesStatStrip } from './DelegatesStatStrip'
import { DelegatesTable } from './DelegatesTable'
import { DelegatesToolbar } from './DelegatesToolbar'
import { exportDelegates } from './delegatesCsv'
import { Pagination } from './Pagination'
import { ReversePaymentDialog } from './ReversePaymentDialog'

type Sort = DelegateFilters['sort']
const today = () => new Date().toISOString().slice(0, 10)

export function HqDelegates() {
  const [filters, setFilters] = useState<FilterState>(EMPTY_FILTERS)
  // Typing waits a moment before searching; the Search button (or Enter) searches at once.
  const [forcedSearch, setForcedSearch] = useState<string | null>(null)
  const debouncedSearch = useDebouncedValue(filters.search)
  const search = forcedSearch ?? debouncedSearch

  const [sort, setSort] = useState<Sort>('newest')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState(25)
  const [details, setDetails] = useState(false)
  const [selected, setSelected] = useState<Map<string, ParticipantRow>>(new Map())
  const [viewing, setViewing] = useState<ParticipantRow | null>(null)
  const [reverseTargets, setReverseTargets] = useState<ParticipantRow[]>([])
  const [exporting, setExporting] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  const query: DelegateFilters = { ...filters, search, sort, page, pageSize }

  const summary = useQuery({ queryKey: ['admin-dashboard'], queryFn: fetchHqSummary })
  const kingspass = useQuery({ queryKey: ['participants', 'kingspass-count'], queryFn: fetchKingspassCount, staleTime: 30_000 })
  const zones = useQuery({
    queryKey: ['participant-zone-options'],
    queryFn: async () => {
      const { data, error } = await supabase.from('zones').select('id, name').order('name')
      if (error) throw error
      return data
    },
  })
  const list = useQuery({ queryKey: ['participants', 'hq', query], queryFn: () => fetchDelegates(query), placeholderData: keepPreviousData })

  const rows = list.data?.rows ?? []
  const total = list.data?.total ?? 0
  const rowIds = rows.map((row) => row.id)
  const pending = useQuery({
    queryKey: ['participants', 'pending-verification', rowIds.join(',')],
    queryFn: () => fetchPendingVerification(rowIds),
    enabled: rows.length > 0,
    staleTime: 30_000,
  })
  const pendingIds = useMemo(() => pending.data ?? new Set<string>(), [pending.data])

  function change(patch: Partial<FilterState>) {
    setFilters((current) => ({ ...current, ...patch }))
    if ('search' in patch) setForcedSearch(null)
    setPage(0)
  }

  function reset() {
    setFilters(EMPTY_FILTERS)
    setForcedSearch('')
    setPage(0)
  }

  const toggleRow = (row: ParticipantRow) =>
    setSelected((current) => {
      const next = new Map(current)
      if (next.has(row.id)) next.delete(row.id)
      else next.set(row.id, row)
      return next
    })

  const togglePage = (checked: boolean) =>
    setSelected((current) => {
      const next = new Map(current)
      for (const row of rows) {
        if (checked) next.set(row.id, row)
        else next.delete(row.id)
      }
      return next
    })

  const selectedRows = [...selected.values()]
  const selectedPaid = selectedRows.filter((row) => row.payment_status === 'paid')
  const tickedOnPage = rows.filter((row) => selected.has(row.id)).length

  async function copyEmails(targets: ParticipantRow[]) {
    const emails = [...new Set(targets.map((row) => row.email).filter((email): email is string => Boolean(email)))]
    if (emails.length === 0) return setNotice('None of these delegates have an email address.')
    try {
      await navigator.clipboard.writeText(emails.join(', '))
      setNotice(`Copied ${emails.length} email ${emails.length === 1 ? 'address' : 'addresses'}.`)
    } catch {
      setNotice('Your browser blocked copying. Allow clipboard access and try again.')
    }
  }

  async function exportMatching() {
    setExporting(true)
    setNotice(null)
    try {
      const all = await fetchAllDelegates(query)
      exportDelegates(`itplc-delegates-${today()}.csv`, all)
      setNotice(`Exported ${all.length.toLocaleString()} delegates.`)
    } catch {
      setNotice('The export failed. Please try again.')
    } finally {
      setExporting(false)
    }
  }

  const exportSelected = () => {
    exportDelegates(`itplc-delegates-selected-${today()}.csv`, selectedRows)
    setNotice(`Exported ${selectedRows.length.toLocaleString()} selected delegates.`)
  }

  const bulkActions: MenuAction[] = [
    { label: 'Export selected', icon: FileDown, onSelect: exportSelected },
    { label: 'Copy emails', icon: Copy, onSelect: () => void copyEmails(selectedRows) },
    { label: selectedPaid.length > 0 ? `Reverse ${selectedPaid.length} payment${selectedPaid.length === 1 ? '' : 's'}…` : 'Reverse payments…', icon: Undo2, onSelect: () => setReverseTargets(selectedPaid), disabled: selectedPaid.length === 0, destructive: true },
  ]
  const exportActions: MenuAction[] = [
    { label: `Export all ${total.toLocaleString()} results`, icon: Download, onSelect: () => void exportMatching(), disabled: total === 0 },
    { label: `Export selected (${selectedRows.length})`, icon: FileDown, onSelect: exportSelected, disabled: selectedRows.length === 0 },
  ]

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5">
      <DelegatesStatStrip summary={summary.data} kingspass={kingspass.data} />

      <DelegatesFilters
        value={filters}
        onChange={change}
        onSubmit={() => {
          setForcedSearch(filters.search)
          setPage(0)
        }}
        onReset={reset}
        zones={zones.data ?? []}
      />

      <p role="status" aria-live="polite" className={notice ? 'rounded-2xl border border-primary/15 bg-primary/5 px-4 py-3 text-sm' : 'sr-only'}>
        {notice}
      </p>

      <section aria-label="Delegate records" className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white">
        <DelegatesToolbar
          ticked={tickedOnPage}
          rowsOnPage={rows.length}
          onTogglePage={togglePage}
          selectedCount={selected.size}
          onClearSelection={() => setSelected(new Map())}
          bulkActions={bulkActions}
          exportActions={exportActions}
          details={details}
          onToggleDetails={() => setDetails((on) => !on)}
          exporting={exporting}
        />
        <DelegatesTable
          rows={rows}
          loading={list.isPending}
          fetching={list.isFetching}
          failed={list.isError}
          onRetry={() => void list.refetch()}
          filtered={hasAnyFilter({ ...filters, search })}
          onClearFilters={reset}
          pendingIds={pendingIds}
          selected={selected}
          onToggleRow={toggleRow}
          details={details}
          sort={sort}
          onSort={(next) => {
            setSort(next)
            setPage(0)
          }}
          onView={setViewing}
          onCopyEmail={(row) => void copyEmails([row])}
          onReverse={(row) => setReverseTargets([row])}
        />
        {total > 0 ? (
          <Pagination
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

      <DelegateDetailsDialog delegate={viewing} pending={viewing ? pendingIds.has(viewing.id) : false} onClose={() => setViewing(null)} />
      <ReversePaymentDialog
        targets={reverseTargets}
        onClose={() => setReverseTargets([])}
        onDone={(message) => {
          setNotice(message)
          setSelected(new Map())
        }}
      />
    </div>
  )
}