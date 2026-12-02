import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { Input, Select } from '@/components/forms/controls'
import { FormField } from '@/components/forms/FormField'
import { GlassCard } from '@/components/shared/GlassCard'
import { COUNTS_QUERY_KEY } from '@/features/dashboard/api'
import { setPaymentStatus } from '@/features/payments/api'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import type { PaymentStatus } from '@/types/domain'
import { PAGE_SIZE, fetchParticipants, type ParticipantFilters } from './api'

interface ParticipantsExplorerProps {
  defaultPayment?: ParticipantFilters['payment']
  /** Show "Mark paid / Mark unpaid" buttons. */
  withPaymentActions?: boolean
  showPageActions?: boolean
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export function ParticipantsExplorer({ defaultPayment = 'all', withPaymentActions = false, showPageActions = false }: ParticipantsExplorerProps) {
  const [search, setSearch] = useState('')
  const [payment, setPayment] = useState<ParticipantFilters['payment']>(defaultPayment)
  const [source, setSource] = useState<ParticipantFilters['source']>('all')
  const [status, setStatus] = useState<ParticipantFilters['status']>('all')
  const [sort, setSort] = useState<ParticipantFilters['sort']>('newest')
  const [page, setPage] = useState(0)
  const debouncedSearch = useDebouncedValue(search)
  const queryClient = useQueryClient()

  const filters: ParticipantFilters = { search: debouncedSearch, payment, source, status, sort, page }
  const list = useQuery({ queryKey: ['participants', filters], queryFn: () => fetchParticipants(filters), placeholderData: keepPreviousData })

  const change = useMutation({
    mutationFn: ({ id, status }: { id: string; status: PaymentStatus }) => setPaymentStatus(id, status),
    onSuccess: async () => {
      await Promise.all([queryClient.invalidateQueries({ queryKey: ['participants'] }), queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY })])
    },
  })

  const total = list.data?.total ?? 0
  const firstShown = total === 0 ? 0 : page * PAGE_SIZE + 1
  const lastShown = Math.min((page + 1) * PAGE_SIZE, total)
  const filtered = debouncedSearch.trim() !== '' || payment !== 'all' || source !== 'all' || status !== 'all'

  return (
    <div className="grid gap-6">
      {showPageActions ? (
        <div className="flex flex-wrap gap-3">
          <Link to={paths.zone.addDelegate} className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Add Delegate</Link>
          <Link to={paths.zone.bulkUpload} className="rounded-full border border-border bg-white/60 px-5 py-2.5 text-sm font-semibold hover:bg-white">Bulk Upload</Link>
        </div>
      ) : null}
      <GlassCard>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FormField id="delegate-search" label="Search" hint="Name, KingsChat, email, phone or country">
            {(control) => (
              <Input
                {...control}
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value)
                  setPage(0)
                }}
              />
            )}
          </FormField>
          <FormField id="delegate-payment" label="Payment">
            {(control) => (
              <Select
                {...control}
                value={payment}
                onChange={(event) => {
                  setPayment(event.target.value as ParticipantFilters['payment'])
                  setPage(0)
                }}
              >
                <option value="all">All</option>
                <option value="paid">Paid</option>
                <option value="unpaid">Unpaid</option>
                <option value="refunded">Refunded</option>
              </Select>
            )}
          </FormField>
          <FormField id="delegate-source" label="Registration source">
            {(control) => (
              <Select
                {...control}
                value={source}
                onChange={(event) => {
                  setSource(event.target.value as ParticipantFilters['source'])
                  setPage(0)
                }}
              >
                <option value="all">All sources</option>
                <option value="public">Registration link</option>
                <option value="zone_ui">Website / UI</option>
                <option value="zone_bulk_upload">Bulk upload only</option>
              </Select>
            )}
          </FormField>
          <FormField id="delegate-status" label="Registration status">
            {(control) => (
              <Select {...control} value={status} onChange={(event) => {
                setStatus(event.target.value as ParticipantFilters['status'])
                setPage(0)
              }}>
                <option value="all">All</option>
                <option value="registered">Registered</option>
                <option value="pending">Pending</option>
                <option value="cancelled">Cancelled</option>
              </Select>
            )}
          </FormField>
          <FormField id="delegate-sort" label="Sort by">
            {(control) => (
              <Select {...control} value={sort} onChange={(event) => {
                setSort(event.target.value as ParticipantFilters['sort'])
                setPage(0)
              }}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="name">Name</option>
              </Select>
            )}
          </FormField>
        </div>
      </GlassCard>

      {change.isError ? (
        <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
          The payment status could not be changed. Please try again.
        </p>
      ) : null}

      <GlassCard className="p-0">
        {list.isError ? (
          <p role="alert" className="p-6 text-destructive">
            The delegates could not be loaded.{' '}
            <button type="button" className="font-semibold underline underline-offset-4" onClick={() => void list.refetch()}>
              Try again
            </button>
          </p>
        ) : null}
        {list.isPending ? <p className="p-6 text-muted-foreground">Loading delegates…</p> : null}
        {list.data && list.data.rows.length === 0 ? (
          <p className="p-6 text-muted-foreground">{filtered ? 'No delegates match these filters.' : 'No delegates have registered in your zone yet.'}</p>
        ) : null}
        {list.data && list.data.rows.length > 0 ? (
          <div className="overflow-x-auto px-2 pt-2">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Delegates in your zone</caption>
              <thead className="text-muted-foreground">
                <tr>
                  {['Name', 'Email', 'Phone', 'Country', 'KingsChat', 'Designation', 'Age range', 'Source / Date', 'Registration', 'Payment'].map((heading) => (
                    <th key={heading} scope="col" className="px-4 py-3 font-medium">
                      {heading}
                    </th>
                  ))}
                  {withPaymentActions ? (
                    <th scope="col" className="px-4 py-3 font-medium">
                      <span className="sr-only">Action</span>
                    </th>
                  ) : null}
                </tr>
              </thead>
              <tbody>
                {list.data.rows.map((row) => (
                  <tr key={row.id} className="border-t border-border">
                    <td className="px-4 py-3 font-medium">
                      {row.title} {row.first_name} {row.surname}
                    </td>
                    <td className="px-4 py-3">{row.email ?? '—'}</td>
                    <td className="px-4 py-3">{row.phone ?? '—'}</td>
                    <td className="px-4 py-3">{row.country ?? '—'}</td>
                    <td className="px-4 py-3">{row.kingschat_username}</td>
                    <td className="px-4 py-3">{row.designation}</td>
                    <td className="px-4 py-3">{row.age_group}</td>
                    <td className="px-4 py-3">
                      {row.registration_source === 'public' ? 'Registration link' : row.registration_source === 'zone_ui' ? 'Website / UI' : 'Bulk upload'}, {dateFormat.format(new Date(row.created_at))}
                    </td>
                    <td className="px-4 py-3">{row.registration_status}</td>
                    <td className="px-4 py-3 font-medium">{row.payment_status === 'paid' ? 'Paid' : row.payment_status === 'refunded' ? 'Refunded' : 'Unpaid'}</td>
                    {withPaymentActions ? (
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={change.isPending || row.payment_status === 'paid'}
                          onClick={() => change.mutate({ id: row.id, status: 'paid' })}
                          className="rounded-full border border-border bg-white/60 px-3.5 py-1.5 text-xs font-semibold hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
                          aria-label={`Mark paid: ${row.first_name} ${row.surname}`}
                        >
                          {row.payment_status === 'paid' ? <><Check aria-hidden className="mr-1 inline size-4" />Paid</> : <><Check aria-hidden className="mr-1 inline size-4" />Mark paid</>}
                        </button>
                      </td>
                    ) : null}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
        {total > 0 ? (
          <div className="flex items-center justify-between gap-3 px-6 py-4 text-sm">
            <p role="status" className="text-muted-foreground">
              Showing {firstShown}–{lastShown} of {total}
            </p>
            <div className="flex gap-2">
              <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="rounded-full border border-border bg-white/60 px-4 py-1.5 font-semibold disabled:opacity-50">
                Previous
              </button>
              <button type="button" disabled={lastShown >= total} onClick={() => setPage((p) => p + 1)} className="rounded-full border border-border bg-white/60 px-4 py-1.5 font-semibold disabled:opacity-50">
                Next
              </button>
            </div>
          </div>
        ) : null}
      </GlassCard>
    </div>
  )
}
