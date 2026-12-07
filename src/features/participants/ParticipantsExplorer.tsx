// import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
// import { Check } from 'lucide-react'
// import { useState } from 'react'
// import { Link } from 'react-router-dom'
// import { paths } from '@/app/router/paths'
// import { Input, Select } from '@/components/forms/controls'
// import { FormField } from '@/components/forms/FormField'
// import { GlassCard } from '@/components/shared/GlassCard'
// import { COUNTS_QUERY_KEY } from '@/features/dashboard/api'
// import { setPaymentStatus } from '@/features/payments/api'
// import { useDebouncedValue } from '@/hooks/useDebouncedValue'
// import type { PaymentStatus } from '@/types/domain'
// import { PAGE_SIZE, fetchParticipants, type ParticipantFilters } from './api'

// interface ParticipantsExplorerProps {
//   defaultPayment?: ParticipantFilters['payment']
//   /** Show "Mark paid / Mark unpaid" buttons. */
//   withPaymentActions?: boolean
//   showPageActions?: boolean
// }

// const dateFormat = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

// export function ParticipantsExplorer({ defaultPayment = 'all', withPaymentActions = false, showPageActions = false }: ParticipantsExplorerProps) {
//   const [search, setSearch] = useState('')
//   const [payment, setPayment] = useState<ParticipantFilters['payment']>(defaultPayment)
//   const [source, setSource] = useState<ParticipantFilters['source']>('all')
//   const [status, setStatus] = useState<ParticipantFilters['status']>('all')
//   const [sort, setSort] = useState<ParticipantFilters['sort']>('newest')
//   const [page, setPage] = useState(0)
//   const debouncedSearch = useDebouncedValue(search)
//   const queryClient = useQueryClient()

//   const filters: ParticipantFilters = { search: debouncedSearch, payment, source, status, sort, page }
//   const list = useQuery({ queryKey: ['participants', filters], queryFn: () => fetchParticipants(filters), placeholderData: keepPreviousData })

//   const change = useMutation({
//     mutationFn: ({ id, status }: { id: string; status: PaymentStatus }) => setPaymentStatus(id, status),
//     onSuccess: async () => {
//       await Promise.all([queryClient.invalidateQueries({ queryKey: ['participants'] }), queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY })])
//     },
//   })

//   const total = list.data?.total ?? 0
//   const firstShown = total === 0 ? 0 : page * PAGE_SIZE + 1
//   const lastShown = Math.min((page + 1) * PAGE_SIZE, total)
//   const filtered = debouncedSearch.trim() !== '' || payment !== 'all' || source !== 'all' || status !== 'all'

//   return (
//     <div className="grid gap-6">
//       {showPageActions ? (
//         <div className="flex flex-wrap gap-3">
//           <Link to={paths.zone.addDelegate} className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90">Add Delegate</Link>
//           <Link to={paths.zone.bulkUpload} className="rounded-full border border-border bg-white/60 px-5 py-2.5 text-sm font-semibold hover:bg-white">Bulk Upload</Link>
//         </div>
//       ) : null}
//       <GlassCard>
//         <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
//           <FormField id="delegate-search" label="Search" hint="Name, KingsChat, email, phone or country">
//             {(control) => (
//               <Input
//                 {...control}
//                 type="search"
//                 value={search}
//                 onChange={(event) => {
//                   setSearch(event.target.value)
//                   setPage(0)
//                 }}
//               />
//             )}
//           </FormField>
//           <FormField id="delegate-payment" label="Payment">
//             {(control) => (
//               <Select
//                 {...control}
//                 value={payment}
//                 onChange={(event) => {
//                   setPayment(event.target.value as ParticipantFilters['payment'])
//                   setPage(0)
//                 }}
//               >
//                 <option value="all">All</option>
//                 <option value="paid">Paid</option>
//                 <option value="unpaid">Unpaid</option>
//                 <option value="refunded">Refunded</option>
//               </Select>
//             )}
//           </FormField>
//           <FormField id="delegate-source" label="Registration source">
//             {(control) => (
//               <Select
//                 {...control}
//                 value={source}
//                 onChange={(event) => {
//                   setSource(event.target.value as ParticipantFilters['source'])
//                   setPage(0)
//                 }}
//               >
//                 <option value="all">All sources</option>
//                 <option value="public">Registration link</option>
//                 <option value="zone_ui">Website / UI</option>
//                 <option value="zone_bulk_upload">Bulk upload only</option>
//               </Select>
//             )}
//           </FormField>
//           <FormField id="delegate-status" label="Registration status">
//             {(control) => (
//               <Select {...control} value={status} onChange={(event) => {
//                 setStatus(event.target.value as ParticipantFilters['status'])
//                 setPage(0)
//               }}>
//                 <option value="all">All</option>
//                 <option value="registered">Registered</option>
//                 <option value="pending">Pending</option>
//                 <option value="cancelled">Cancelled</option>
//               </Select>
//             )}
//           </FormField>
//           <FormField id="delegate-sort" label="Sort by">
//             {(control) => (
//               <Select {...control} value={sort} onChange={(event) => {
//                 setSort(event.target.value as ParticipantFilters['sort'])
//                 setPage(0)
//               }}>
//                 <option value="newest">Newest first</option>
//                 <option value="oldest">Oldest first</option>
//                 <option value="name">Name</option>
//               </Select>
//             )}
//           </FormField>
//         </div>
//       </GlassCard>

//       {change.isError ? (
//         <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
//           The payment status could not be changed. Please try again.
//         </p>
//       ) : null}

//       <GlassCard className="p-0">
//         {list.isError ? (
//           <p role="alert" className="p-6 text-destructive">
//             The delegates could not be loaded.{' '}
//             <button type="button" className="font-semibold underline underline-offset-4" onClick={() => void list.refetch()}>
//               Try again
//             </button>
//           </p>
//         ) : null}
//         {list.isPending ? <p className="p-6 text-muted-foreground">Loading delegates…</p> : null}
//         {list.data && list.data.rows.length === 0 ? (
//           <p className="p-6 text-muted-foreground">{filtered ? 'No delegates match these filters.' : 'No delegates have registered in your zone yet.'}</p>
//         ) : null}
//         {list.data && list.data.rows.length > 0 ? (
//           <div className="overflow-x-auto px-2 pt-2">
//             <table className="w-full text-left text-sm">
//               <caption className="sr-only">Delegates in your zone</caption>
//               <thead className="text-muted-foreground">
//                 <tr>
//                   {['Name', 'Email', 'Phone', 'Country', 'KingsChat', 'Designation', 'Age range', 'Source / Date', 'Registration', 'Payment'].map((heading) => (
//                     <th key={heading} scope="col" className="px-4 py-3 font-medium">
//                       {heading}
//                     </th>
//                   ))}
//                   {withPaymentActions ? (
//                     <th scope="col" className="px-4 py-3 font-medium">
//                       <span className="sr-only">Action</span>
//                     </th>
//                   ) : null}
//                 </tr>
//               </thead>
//               <tbody>
//                 {list.data.rows.map((row) => (
//                   <tr key={row.id} className="border-t border-border">
//                     <td className="px-4 py-3 font-medium">
//                       {row.title} {row.first_name} {row.surname}
//                     </td>
//                     <td className="px-4 py-3">{row.email ?? '—'}</td>
//                     <td className="px-4 py-3">{row.phone ?? '—'}</td>
//                     <td className="px-4 py-3">{row.country ?? '—'}</td>
//                     <td className="px-4 py-3">{row.kingschat_username}</td>
//                     <td className="px-4 py-3">{row.designation}</td>
//                     <td className="px-4 py-3">{row.age_group}</td>
//                     <td className="px-4 py-3">
//                       {row.registration_source === 'public' ? 'Registration link' : row.registration_source === 'zone_ui' ? 'Website / UI' : 'Bulk upload'}, {dateFormat.format(new Date(row.created_at))}
//                     </td>
//                     <td className="px-4 py-3">{row.registration_status}</td>
//                     <td className="px-4 py-3 font-medium">{row.payment_status === 'paid' ? 'Paid' : row.payment_status === 'refunded' ? 'Refunded' : 'Unpaid'}</td>
//                     {withPaymentActions ? (
//                       <td className="px-4 py-3 text-right">
//                         <button
//                           type="button"
//                           disabled={change.isPending || row.payment_status === 'paid'}
//                           onClick={() => change.mutate({ id: row.id, status: 'paid' })}
//                           className="rounded-full border border-border bg-white/60 px-3.5 py-1.5 text-xs font-semibold hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
//                           aria-label={`Mark paid: ${row.first_name} ${row.surname}`}
//                         >
//                           {row.payment_status === 'paid' ? <><Check aria-hidden className="mr-1 inline size-4" />Paid</> : <><Check aria-hidden className="mr-1 inline size-4" />Mark paid</>}
//                         </button>
//                       </td>
//                     ) : null}
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         ) : null}
//         {total > 0 ? (
//           <div className="flex items-center justify-between gap-3 px-6 py-4 text-sm">
//             <p role="status" className="text-muted-foreground">
//               Showing {firstShown}–{lastShown} of {total}
//             </p>
//             <div className="flex gap-2">
//               <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="rounded-full border border-border bg-white/60 px-4 py-1.5 font-semibold disabled:opacity-50">
//                 Previous
//               </button>
//               <button type="button" disabled={lastShown >= total} onClick={() => setPage((p) => p + 1)} className="rounded-full border border-border bg-white/60 px-4 py-1.5 font-semibold disabled:opacity-50">
//                 Next
//               </button>
//             </div>
//           </div>
//         ) : null}
//       </GlassCard>
//     </div>
//   )
// }


import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  ArrowUpDown,
  BadgeCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  Link2,
  ListChecks,
  MapPinned,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  SearchX,
  Tag,
  Upload,
  Users,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useState, type ChangeEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { BLUE, NAVY } from '@/features/auth/authStyles'
import { reverseRegistrationPayment } from '@/features/allocations/api'
import { COUNTS_QUERY_KEY } from '@/features/dashboard/api'
import { useAuth } from '@/lib/auth-context'
import { supabase } from '@/lib/supabase'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { cn } from '@/lib/utils'
import { DESIGNATIONS } from '@/types/domain'
import { PAGE_SIZE, fetchParticipants, type ParticipantFilters, type ParticipantRow } from './api'

interface ParticipantsExplorerProps {
  defaultPayment?: ParticipantFilters['payment']
  /** Hide the payment filter so the list stays on defaultPayment (used by the Payments page). */
  lockPayment?: boolean
  showPageActions?: boolean
  /** HQ only: allow reversing a confirmed delegate payment. */
  withReverseAction?: boolean
  /** HQ only: show a zone filter. */
  withZoneFilter?: boolean
}

const paymentLabel = (status: string) => (status === 'paid' ? 'Paid' : status === 'refunded' ? 'Refunded' : 'Unpaid')

const registrationLabel = (status: string) =>
  status === 'registered' ? 'Registered' : status === 'cancelled' ? 'Cancelled' : status === 'pending' ? 'Pending' : status

const qrLabel = (status: string) => (status === 'issued' ? 'Issued' : 'Pending')

const toolsPassLabel = (status: string) =>
  status === 'approved'
    ? 'Approved'
    : status === 'activated'
      ? 'Activated'
      : status === 'failed'
        ? 'Failed'
        : 'Pending approval'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const pill = 'rounded-full border border-border bg-white/80 backdrop-blur-xl'

function PaymentBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        status === 'paid'
          ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
          : status === 'refunded'
            ? 'bg-amber-50 text-amber-700 ring-amber-600/15'
            : 'bg-rose-50 text-rose-700 ring-rose-600/15',
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {paymentLabel(status)}
    </span>
  )
}

function RegistrationBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        status === 'registered'
          ? 'bg-sky-50 text-sky-700 ring-sky-600/20'
          : status === 'cancelled'
            ? 'bg-rose-50 text-rose-700 ring-rose-600/15'
            : 'bg-amber-50 text-amber-700 ring-amber-600/15',
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {registrationLabel(status)}
    </span>
  )
}

function QrBadge({ status }: { status: string }) {
  const issued = status === 'issued'
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        issued ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' : 'bg-slate-100 text-slate-600 ring-slate-500/15',
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {qrLabel(status)}
    </span>
  )
}

function ToolsPassBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        status === 'activated'
          ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
          : status === 'approved'
            ? 'bg-sky-50 text-sky-700 ring-sky-600/20'
            : status === 'failed'
              ? 'bg-rose-50 text-rose-700 ring-rose-600/15'
              : 'bg-slate-100 text-slate-600 ring-slate-500/15',
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {toolsPassLabel(status)}
    </span>
  )
}

const kingspassLabel = (status: string) =>
  status === 'success' ? 'Success' : status === 'pending' ? 'Pending' : 'Not exported'

function KingspassBadge({ status }: { status: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
        status === 'success'
          ? 'bg-emerald-50 text-emerald-700 ring-emerald-600/20'
          : status === 'pending'
            ? 'bg-sky-50 text-sky-700 ring-sky-600/20'
            : 'bg-slate-100 text-slate-600 ring-slate-500/15',
      )}
    >
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {kingspassLabel(status)}
    </span>
  )
}

interface FilterSelectProps {
  label: string
  icon: LucideIcon
  value: string
  onChange: (event: ChangeEvent<HTMLSelectElement>) => void
  children: ReactNode
  /** Extra classes for the wrapper, e.g. to span both columns on phones */
  className?: string
}

/** Pill dropdown with a leading icon; the first option doubles as the label, e.g. "All sources". */
function FilterSelect({ label, icon: Icon, value, onChange, children, className }: FilterSelectProps) {
  return (
    <div className={cn('relative', className)}>
      {/* z-10 keeps the icons above the blurred select, which otherwise paints over them */}
      <Icon aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
      <select
        aria-label={label}
        value={value}
        onChange={onChange}
        className={cn(pill, 'h-10 w-full appearance-none pr-9 pl-10 text-sm transition-colors hover:bg-white', focusRing)}
      >
        {children}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  )
}

const TABLE_HEADINGS = ['Delegate', 'Category', 'Zone', 'Registration', 'Payment', 'QR Code', 'Kings Pass', 'KingsPass']
const SKELETON_ROWS = Math.min(PAGE_SIZE, 8)

/**
 * A soft shape. They pulse slowly and out of step (each is delayed a little more than the last),
 * which reads as a gentle wave down the list rather than everything blinking at once.
 */
function Bone({ className = '', step = 0 }: { className?: string; step?: number }) {
  return (
    <span
      aria-hidden
      className={cn('block animate-pulse bg-[#14172b]/[0.07] [animation-duration:1.8s] motion-reduce:animate-none', className)}
      style={{ animationDelay: `${step * 140}ms` }}
    />
  )
}

/** Loading placeholder with the same two layouts as the real list: cards below xl, a table from xl up. */
function DelegatesSkeleton() {
  const rows = Array.from({ length: SKELETON_ROWS }, (_, i) => i)

  return (
    <div role="status" aria-busy="true">
      <span className="sr-only">Loading delegates…</span>

      {/* Phones and tablets */}
      <ul aria-hidden className="grid divide-y divide-border xl:hidden">
        {rows.map((i) => (
          <li key={i} className="grid gap-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <Bone className="mt-0.5 h-4 w-44 max-w-[60%] rounded-full" step={i} />
              <Bone className="h-5 w-16 rounded-full" step={i} />
            </div>
            <div className="grid grid-cols-2 gap-x-4 gap-y-3">
              {[0, 1, 2, 3].map((n) => (
                <div key={n} className="grid gap-1.5">
                  <Bone className="h-2.5 w-12 rounded-full" step={i + 1} />
                  <Bone className="h-3.5 w-24 rounded-full" step={i + 2} />
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>

      {/* Wide screens: real headings (they never change), placeholder cells */}
      <div aria-hidden className="hidden overflow-x-auto xl:block">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-xs text-muted-foreground" style={{ backgroundColor: `${BLUE}0d` }}>
              {TABLE_HEADINGS.map((heading) => (
                <th key={heading} scope="col" className="px-4 py-2.5 font-medium whitespace-nowrap">
                  {heading}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.map((i) => (
              <tr key={i} className="align-middle">
                <td className="px-4 py-3.5">
                  <Bone className="h-4 w-44 rounded-full" step={i} />
                </td>
                <td className="px-4 py-3.5">
                  <Bone className="h-3.5 w-28 rounded-full" step={i + 1} />
                </td>
                <td className="px-4 py-3.5">
                  <Bone className="h-3.5 w-24 rounded-full" step={i + 1} />
                </td>
                <td className="px-4 py-3.5">
                  <Bone className="h-3.5 w-32 rounded-full" step={i + 2} />
                  <Bone className="mt-1.5 h-2.5 w-16 rounded-full" step={i + 2} />
                </td>
                <td className="px-4 py-3.5">
                  <Bone className="h-5 w-16 rounded-full" step={i + 2} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

const pageButton = cn(pill, 'inline-flex h-9 items-center justify-center gap-1 px-3.5 text-sm font-medium transition-colors hover:bg-white disabled:opacity-50 max-sm:flex-1', focusRing)

export function ParticipantsExplorer({ defaultPayment = 'all', lockPayment = false, showPageActions = false, withReverseAction = false, withZoneFilter = false }: ParticipantsExplorerProps) {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const [search, setSearch] = useState('')
  const [payment, setPayment] = useState<ParticipantFilters['payment']>(defaultPayment)
  const [status, setStatus] = useState<ParticipantFilters['status']>('all')
  const [source, setSource] = useState<ParticipantFilters['source']>('all')
  const [qr, setQr] = useState<ParticipantFilters['qr']>('all')
  const [toolsPass, setToolsPass] = useState<ParticipantFilters['toolsPass']>('all')
  const [kingspass, setKingspass] = useState<ParticipantFilters['kingspass']>('all')
  const [zone, setZone] = useState<string>('all')
  const [designation, setDesignation] = useState<string>('all')
  const [dateFrom, setDateFrom] = useState<string>('')
  const [dateTo, setDateTo] = useState<string>('')
  const [sort, setSort] = useState<ParticipantFilters['sort']>('newest')
  const [page, setPage] = useState(0)
  const debouncedSearch = useDebouncedValue(search)

  const zones = useQuery({
    queryKey: ['participant-zone-options'],
    queryFn: async () => {
      const { data, error } = await supabase.from('zones').select('id, name').order('name')
      if (error) throw error
      return data
    },
    enabled: withZoneFilter,
  })

  const filters: ParticipantFilters = {
    search: debouncedSearch,
    payment,
    source,
    status,
    qr,
    toolsPass,
    kingspass,
    zone: withZoneFilter ? zone : 'all',
    designation,
    dateFrom,
    dateTo,
    sort,
    page,
  }
  const list = useQuery({ queryKey: ['participants', filters], queryFn: () => fetchParticipants(filters), placeholderData: keepPreviousData })

  const total = list.data?.total ?? 0
  const firstShown = total === 0 ? 0 : page * PAGE_SIZE + 1
  const lastShown = Math.min((page + 1) * PAGE_SIZE, total)
  const filtered =
    debouncedSearch.trim() !== '' ||
    payment !== defaultPayment ||
    status !== 'all' ||
    source !== 'all' ||
    qr !== 'all' ||
    toolsPass !== 'all' ||
    kingspass !== 'all' ||
    (withZoneFilter && zone !== 'all') ||
    designation !== 'all' ||
    dateFrom !== '' ||
    dateTo !== ''
  const rows = list.data?.rows ?? []

  const reverse = useMutation({
    mutationFn: ({ id, reason }: { id: string; reason: string }) => {
      if (!profile?.id) throw new Error('Your administrator session is unavailable.')
      return reverseRegistrationPayment(profile.id, id, reason)
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['participants'] }),
        queryClient.invalidateQueries({ queryKey: ['zone-allocations'] }),
        queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
      ])
    },
  })

  function askReverse(row: ParticipantRow) {
    const reason = window.prompt(`Reason for reversing the confirmed payment for ${row.first_name} ${row.surname}:`, '')
    if (reason && reason.trim()) reverse.mutate({ id: row.id, reason: reason.trim() })
  }

  function clearFilters() {
    setSearch('')
    setPayment(defaultPayment)
    setStatus('all')
    setSource('all')
    setQr('all')
    setToolsPass('all')
    setKingspass('all')
    setZone('all')
    setDesignation('all')
    setDateFrom('')
    setDateTo('')
    setPage(0)
  }

  const emptyTitle = filtered ? 'No delegates found' : lockPayment ? 'No payments yet' : 'No delegates yet'
  const emptyText = filtered
    ? 'Nothing matches your search or filters. Try a different name, or clear the filters to see everyone.'
    : lockPayment
      ? 'Participants confirmed by the Super Admin will show up here.'
      : 'Delegates who register in your zone will show up here.'

  return (
    <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-3 sm:gap-4">
      {/* Optional count + actions row (the pages put their buttons in the page header instead) */}
      {showPageActions ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-muted-foreground">
            {total} {total === 1 ? 'delegate' : 'delegates'}
          </p>
          <div className="flex gap-2">
            <Link to={paths.zone.bulkUpload} className={cn(pill, 'inline-flex h-10 items-center gap-2 px-4 text-sm font-semibold transition-colors hover:bg-white', focusRing)}>
              <Upload aria-hidden className="size-4" />
              Bulk Upload
            </Link>
            <Link
              to={paths.zone.addDelegate}
              className={cn('inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90', focusRing)}
            >
              <Plus aria-hidden className="size-4" />
              Add Delegate
            </Link>
          </div>
        </div>
      ) : null}

      {/* Search and filters in one row */}
      <div className="flex flex-wrap gap-2.5">
        <div className="relative w-full sm:w-64">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            aria-label="Search delegates"
            placeholder="Search delegates"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(0)
            }}
            className={cn(pill, 'h-10 w-full pr-4 pl-10 text-sm placeholder:text-muted-foreground', focusRing)}
          />
        </div>

        {lockPayment ? null : (
          <FilterSelect
            label="Payment"
            icon={CreditCard}
            value={payment}
            onChange={(event) => {
              setPayment(event.target.value as ParticipantFilters['payment'])
              setPage(0)
            }}
          >
            <option value="all">All payments</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
            <option value="refunded">Refunded</option>
          </FilterSelect>
        )}

        <FilterSelect
          label="Registration status"
          icon={ListChecks}
          value={status}
          onChange={(event) => {
            setStatus(event.target.value as ParticipantFilters['status'])
            setPage(0)
          }}
        >
          <option value="all">All registrations</option>
          <option value="registered">Registered</option>
          <option value="pending">Pending</option>
          <option value="cancelled">Cancelled</option>
        </FilterSelect>

        <FilterSelect
          label="Registration source"
          icon={Link2}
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
        </FilterSelect>

        <FilterSelect
          label="QR code status"
          icon={QrCode}
          value={qr}
          onChange={(event) => {
            setQr(event.target.value as ParticipantFilters['qr'])
            setPage(0)
          }}
        >
          <option value="all">All QR codes</option>
          <option value="issued">QR issued</option>
          <option value="pending">QR pending</option>
        </FilterSelect>

        <FilterSelect
          label="Kings Pass status"
          icon={BadgeCheck}
          value={toolsPass}
          onChange={(event) => {
            setToolsPass(event.target.value as ParticipantFilters['toolsPass'])
            setPage(0)
          }}
        >
          <option value="all">All Kings Pass</option>
          <option value="pending">Pending approval</option>
          <option value="approved">Approved</option>
          <option value="activated">Activated</option>
          <option value="failed">Failed</option>
        </FilterSelect>

        <FilterSelect
          label="KingsPass status"
          icon={BadgeCheck}
          value={kingspass}
          onChange={(event) => {
            setKingspass(event.target.value as ParticipantFilters['kingspass'])
            setPage(0)
          }}
        >
          <option value="all">All KingsPass</option>
          <option value="not_exported">Not exported</option>
          <option value="pending">Pending</option>
          <option value="success">Success</option>
        </FilterSelect>

        <FilterSelect
          label="Designation"
          icon={Tag}
          value={designation}
          onChange={(event) => {
            setDesignation(event.target.value)
            setPage(0)
          }}
        >
          <option value="all">All designations</option>
          {DESIGNATIONS.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </FilterSelect>

        {withZoneFilter ? (
          <FilterSelect
            label="Zone"
            icon={MapPinned}
            value={zone}
            onChange={(event) => {
              setZone(event.target.value)
              setPage(0)
            }}
          >
            <option value="all">All zones</option>
            {(zones.data ?? []).map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </FilterSelect>
        ) : null}

        <div className="relative w-full sm:w-64">
          <input
            type="date"
            aria-label="Registered from"
            placeholder="From date"
            value={dateFrom}
            onChange={(event) => {
              setDateFrom(event.target.value)
              setPage(0)
            }}
            className={cn(pill, 'h-10 w-full pr-4 pl-4 text-sm placeholder:text-muted-foreground', focusRing)}
          />
        </div>
        <div className="relative w-full sm:w-64">
          <input
            type="date"
            aria-label="Registered to"
            placeholder="To date"
            value={dateTo}
            onChange={(event) => {
              setDateTo(event.target.value)
              setPage(0)
            }}
            className={cn(pill, 'h-10 w-full pr-4 pl-4 text-sm placeholder:text-muted-foreground', focusRing)}
          />
        </div>

        {/* Sort */}
        <FilterSelect
          label="Sort by"
          icon={ArrowUpDown}
          value={sort}
          onChange={(event) => {
            setSort(event.target.value as ParticipantFilters['sort'])
            setPage(0)
          }}
        >
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="name">Name</option>
        </FilterSelect>
      </div>

      {reverse.isError ? (
        <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
          The payment could not be reversed. Please try again.
        </p>
      ) : null}

      {/* Table card */}
      <div
        aria-busy={list.isFetching}
        className={cn(
          'min-w-0 overflow-hidden rounded-2xl border border-border bg-white/80 backdrop-blur-xl transition-opacity duration-200',
          list.isPlaceholderData && 'opacity-60',
        )}
      >
        {list.isError ? (
          <p role="alert" className="flex flex-wrap items-center gap-3 p-5 text-destructive">
            The delegates could not be loaded.
            <button
              type="button"
              className={cn('inline-flex items-center gap-1.5 font-semibold underline underline-offset-4', focusRing)}
              onClick={() => void list.refetch()}
            >
              <RefreshCw aria-hidden className="size-3.5" />
              Try again
            </button>
          </p>
        ) : null}
        {list.isPending ? <DelegatesSkeleton /> : null}

        {list.data && rows.length === 0 ? (
          <div className="grid justify-items-center gap-4 px-6 py-14 text-center">
            <span className="grid size-12 place-items-center rounded-full" style={{ backgroundColor: `${BLUE}12`, color: BLUE }}>
              {filtered ? <SearchX aria-hidden className="size-5" /> : <Users aria-hidden className="size-5" />}
            </span>

            <div>
              <p className="font-semibold" style={{ color: NAVY }}>
                {emptyTitle}
              </p>
              <p className="mt-1 max-w-sm text-sm text-muted-foreground">{emptyText}</p>
            </div>

            {filtered ? (
              <button
                type="button"
                onClick={clearFilters}
                className={cn(pill, 'inline-flex h-10 items-center gap-2 px-4 text-sm font-semibold transition-colors hover:bg-white', focusRing)}
              >
                <X aria-hidden className="size-4" />
                Clear filters
              </button>
            ) : lockPayment ? (
              <Link to={paths.zone.delegates} className={cn(pill, 'inline-flex h-10 items-center gap-2 px-4 text-sm font-semibold transition-colors hover:bg-white', focusRing)}>
                <Users aria-hidden className="size-4" />
                Go to Delegates
              </Link>
            ) : (
              <Link
                to={paths.zone.addDelegate}
                className={cn('inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90', focusRing)}
              >
                <Plus aria-hidden className="size-4" />
                Add Delegate
              </Link>
            )}
          </div>
        ) : null}

        {rows.length > 0 ? (
          <>
            {/* Phones and tablets: one card per delegate */}
            <ul className="grid divide-y divide-border xl:hidden" aria-label="Delegates in your zone">
              {rows.map((row) => (
                <li key={row.id} className="grid gap-3 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 font-semibold break-words" style={{ color: NAVY }}>
                      {row.title} {row.first_name} {row.surname}
                    </p>
                    <PaymentBadge status={row.payment_status} />
                  </div>

                  <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
                    <div className="min-w-0">
                      <dt className="text-xs text-muted-foreground">Category</dt>
                      <dd className="font-medium break-words">{row.designation ?? '—'}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs text-muted-foreground">Zone</dt>
                      <dd className="font-medium break-words">{row.zone_name}</dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs text-muted-foreground">Registration</dt>
                      <dd className="font-medium">
                        <RegistrationBadge status={row.registration_status} />
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs text-muted-foreground">QR code</dt>
                      <dd className="font-medium">
                        <QrBadge status={row.qr_status} />
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs text-muted-foreground">Kings Pass</dt>
                      <dd className="font-medium">
                        <ToolsPassBadge status={row.tools_pass_status} />
                      </dd>
                    </div>
                    <div className="min-w-0">
                      <dt className="text-xs text-muted-foreground">KingsPass</dt>
                      <dd className="font-medium">
                        <KingspassBadge status={row.kingspass_status} />
                      </dd>
                    </div>
                  </dl>

                  {withReverseAction && row.payment_status === 'paid' ? (
                    <button
                      type="button"
                      disabled={reverse.isPending}
                      onClick={() => askReverse(row)}
                      className="w-fit rounded-full border border-destructive/40 px-3 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/5 disabled:opacity-50"
                    >
                      Reverse payment
                    </button>
                  ) : null}
                </li>
              ))}
            </ul>

            {/* Wide screens: clean columns */}
            <div className="hidden overflow-x-auto xl:block">
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Delegates in your zone</caption>
                <thead>
                  <tr className="border-b border-border text-xs text-muted-foreground" style={{ backgroundColor: `${BLUE}0d` }}>
                    {TABLE_HEADINGS.map((heading) => (
                      <th key={heading} scope="col" className="px-4 py-2.5 font-medium whitespace-nowrap">
                        {heading}
                      </th>
                    ))}
                    {withReverseAction ? (
                      <th scope="col" className="px-4 py-2.5 font-medium whitespace-nowrap">
                        <span className="sr-only">Action</span>
                      </th>
                    ) : null}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {rows.map((row) => (
                    <tr key={row.id} className="align-middle transition-colors hover:bg-muted/30">
                      <td className="px-4 py-3 font-semibold whitespace-nowrap" style={{ color: NAVY }}>
                        {row.title} {row.first_name} {row.surname}
                      </td>
                      <td className="px-4 py-3">{row.designation ?? '—'}</td>
                      <td className="px-4 py-3">{row.zone_name}</td>
                      <td className="px-4 py-3">
                        <RegistrationBadge status={row.registration_status} />
                      </td>
                      <td className="px-4 py-3">
                        <PaymentBadge status={row.payment_status} />
                      </td>
                      <td className="px-4 py-3">
                        <QrBadge status={row.qr_status} />
                      </td>
                      <td className="px-4 py-3">
                        <ToolsPassBadge status={row.tools_pass_status} />
                      </td>
                      <td className="px-4 py-3">
                        <KingspassBadge status={row.kingspass_status} />
                      </td>
                      {withReverseAction ? (
                        <td className="px-4 py-3 text-right">
                          {row.payment_status === 'paid' ? (
                            <button
                              type="button"
                              disabled={reverse.isPending}
                              onClick={() => askReverse(row)}
                              className="rounded-full border border-destructive/40 px-3 py-1.5 text-xs font-semibold text-destructive hover:bg-destructive/5 disabled:opacity-50"
                            >
                              Reverse
                            </button>
                          ) : null}
                        </td>
                      ) : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : null}
      </div>

      {/* Pagination sits below the card */}
      {total > 0 ? (
        <div className="flex flex-col gap-2.5 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p role="status" className="text-muted-foreground">
            {firstShown}–{lastShown} of {total}
          </p>
          <div className="flex gap-2">
            <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className={pageButton}>
              <ChevronLeft aria-hidden className="size-4" />
              Previous
            </button>
            <button type="button" disabled={lastShown >= total} onClick={() => setPage((p) => p + 1)} className={pageButton}>
              Next
              <ChevronRight aria-hidden className="size-4" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}