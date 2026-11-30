import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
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
}

const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export function ParticipantsExplorer({ defaultPayment = 'all', withPaymentActions = false }: ParticipantsExplorerProps) {
  const [search, setSearch] = useState('')
  const [payment, setPayment] = useState<ParticipantFilters['payment']>(defaultPayment)
  const [source, setSource] = useState<ParticipantFilters['source']>('all')
  const [page, setPage] = useState(0)
  const debouncedSearch = useDebouncedValue(search)
  const queryClient = useQueryClient()

  const filters: ParticipantFilters = { search: debouncedSearch, payment, source, page }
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
  const filtered = debouncedSearch.trim() !== '' || payment !== 'all' || source !== 'all'

  return (
    <div className="grid gap-6">
      <GlassCard>
        <div className="grid gap-4 sm:grid-cols-3">
          <FormField id="participant-search" label="Search" hint="Name, surname or KingsChat username">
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
          <FormField id="participant-payment" label="Payment">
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
              </Select>
            )}
          </FormField>
          <FormField id="participant-source" label="Registered">
            {(control) => (
              <Select
                {...control}
                value={source}
                onChange={(event) => {
                  setSource(event.target.value as ParticipantFilters['source'])
                  setPage(0)
                }}
              >
                <option value="all">Online and bulk upload</option>
                <option value="public">Online only</option>
                <option value="zone_bulk_upload">Bulk upload only</option>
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
            The participants could not be loaded.{' '}
            <button type="button" className="font-semibold underline underline-offset-4" onClick={() => void list.refetch()}>
              Try again
            </button>
          </p>
        ) : null}
        {list.isPending ? <p className="p-6 text-muted-foreground">Loading participants…</p> : null}
        {list.data && list.data.rows.length === 0 ? (
          <p className="p-6 text-muted-foreground">{filtered ? 'No participants match these filters.' : 'No participants have registered in your zone yet.'}</p>
        ) : null}
        {list.data && list.data.rows.length > 0 ? (
          <div className="overflow-x-auto px-2 pt-2">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Participants in your zone</caption>
              <thead className="text-muted-foreground">
                <tr>
                  {['Name', 'KingsChat', 'Designation', 'Age range', 'Registered', 'Payment'].map((heading) => (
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
                    <td className="px-4 py-3">{row.kingschat_username}</td>
                    <td className="px-4 py-3">{row.designation}</td>
                    <td className="px-4 py-3">{row.age_group}</td>
                    <td className="px-4 py-3">
                      {row.registration_source === 'public' ? 'Online' : 'Bulk upload'}, {dateFormat.format(new Date(row.created_at))}
                    </td>
                    <td className="px-4 py-3 font-medium">{row.payment_status === 'paid' ? 'Paid' : 'Unpaid'}</td>
                    {withPaymentActions ? (
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          disabled={change.isPending}
                          onClick={() => change.mutate({ id: row.id, status: row.payment_status === 'paid' ? 'unpaid' : 'paid' })}
                          className="rounded-full border border-border bg-white/60 px-3.5 py-1.5 text-xs font-semibold hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
                          aria-label={`${row.payment_status === 'paid' ? 'Mark unpaid' : 'Mark paid'}: ${row.first_name} ${row.surname}`}
                        >
                          {row.payment_status === 'paid' ? 'Mark unpaid' : 'Mark paid'}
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
