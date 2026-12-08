// import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
// import { Download, Loader2, Search } from 'lucide-react'
// import { useMemo, useState } from 'react'

// import { PageContainer } from '@/components/shared/PageContainer'
// import { exportKingsPass } from '@/features/publications/api'
// import { setKingspassStatus } from '@/features/kingspass/api'
// import { PAGE_SIZE, fetchParticipants, type ParticipantFilters } from '@/features/participants/api'
// import { useAuth } from '@/lib/auth-context'
// import { supabase } from '@/lib/supabase'

// const fieldClass =
//   'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'
// const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

// const kingspassLabel = (status: string) =>
//   status === 'success' ? 'Success' : status === 'pending' ? 'Pending' : 'Not exported'

// const kingspassTone: Record<string, string> = {
//   success: 'bg-emerald-50 text-emerald-700',
//   pending: 'bg-sky-50 text-sky-700',
//   not_exported: 'bg-slate-100 text-slate-600',
// }

// export default function KingsPassPage() {
//   const { profile } = useAuth()
//   const queryClient = useQueryClient()
//   const [zone, setZone] = useState('all')
//   const [search, setSearch] = useState('')
//   const [page, setPage] = useState(0)
//   const [notice, setNotice] = useState<string | null>(null)
//   const [error, setError] = useState<string | null>(null)

//   const zones = useQuery({
//     queryKey: ['kingspass-zones'],
//     queryFn: async () => {
//       const { data, error } = await supabase.from('zones').select('id, name').order('name')
//       if (error) throw error
//       return data
//     },
//   })

//   const filters: ParticipantFilters = {
//     search,
//     payment: 'paid',
//     source: 'all',
//     status: 'registered',
//     qr: 'all',
//     toolsPass: 'all',
//     kingspass: 'all',
//     zone,
//     designation: 'all',
//     sort: 'name',
//     page,
//   }

//   const list = useQuery({ queryKey: ['kingspass-delegates', filters], queryFn: () => fetchParticipants(filters), placeholderData: keepPreviousData })

//   const rows = list.data?.rows ?? []
//   const total = list.data?.total ?? 0
//   const lastShown = Math.min((page + 1) * PAGE_SIZE, total)
//   const zoneName = useMemo(() => new Map((zones.data ?? []).map((item) => [item.id, item.name])), [zones.data])

//   const runExport = useMutation({
//     mutationFn: async () => {
//       const result = await exportKingsPass({ zoneId: zone === 'all' ? undefined : zone })
//       return result
//     },
//     onSuccess: (result) => {
//       if (result.url) window.open(result.url, '_blank', 'noopener,noreferrer')
//       setNotice(`Export ready — ${result.total} paid delegate(s) included and marked Pending.`)
//       setError(null)
//       void queryClient.invalidateQueries({ queryKey: ['kingspass-delegates'] })
//     },
//     onError: (err) => setError(err instanceof Error ? err.message : 'The export could not be generated.'),
//   })

//   const markSuccess = useMutation({
//     mutationFn: (id: string) => {
//       if (!profile?.id) throw new Error('Your administrator session is unavailable.')
//       return setKingspassStatus(profile.id, [id], 'success', 'KingsPass processing confirmed by HQ')
//     },
//     onSuccess: async () => {
//       setNotice('Delegate marked as Success.')
//       setError(null)
//       await queryClient.invalidateQueries({ queryKey: ['kingspass-delegates'] })
//     },
//     onError: (err) => setError(err instanceof Error ? err.message : 'The status could not be updated.'),
//   })

//   return (
//     <PageContainer className="grid gap-6 py-6 sm:py-10">
//       <header>
//         <p className="text-sm font-semibold uppercase tracking-widest text-primary">HQ KingsPass</p>
//         <h1 className="mt-1 text-2xl font-bold sm:text-3xl">KingsPass Export</h1>
//         <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
//           Export paid delegates for KingsPass. Exporting marks delegates as Pending only; it does not mean KingsPass processing is complete. Confirm processing here to mark them Success.
//         </p>
//       </header>

//       {notice ? <p role="status" className="rounded-2xl border border-emerald-600/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p> : null}
//       {error ? <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}

//       <div className="flex flex-wrap items-end gap-2.5">
//         <div className="relative w-full sm:w-72">
//           <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
//           <input
//             type="search"
//             aria-label="Search paid delegates"
//             placeholder="Search paid delegates"
//             value={search}
//             onChange={(event) => {
//               setSearch(event.target.value)
//               setPage(0)
//             }}
//             className={`${fieldClass} pl-10`}
//           />
//         </div>
//         <select aria-label="Filter by zone" className={`${fieldClass} sm:w-64`} value={zone} onChange={(event) => { setZone(event.target.value); setPage(0) }}>
//           <option value="all">All zones</option>
//           {(zones.data ?? []).map((item) => (
//             <option key={item.id} value={item.id}>
//               {item.name}
//             </option>
//           ))}
//         </select>
//         <button
//           type="button"
//           disabled={runExport.isPending}
//           onClick={() => runExport.mutate()}
//           className={`inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50 ${focusRing}`}
//         >
//           {runExport.isPending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Download aria-hidden className="size-4" />}
//           Export CSV
//         </button>
//       </div>

//       {list.isError ? <p role="alert" className="text-sm text-destructive">Paid delegates could not be loaded.</p> : null}
//       {list.isPending ? <p className="text-sm text-muted-foreground">Loading paid delegates…</p> : null}
//       {list.data && rows.length === 0 ? (
//         <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No paid delegates match these filters.</p>
//       ) : null}

//       {rows.length > 0 ? (
//         <>
//           <div className="overflow-x-auto rounded-2xl border border-border bg-white/80">
//             <table className="w-full min-w-[52rem] text-left text-sm">
//               <thead className="bg-secondary text-xs text-muted-foreground">
//                 <tr>
//                   <th className="px-4 py-3 font-semibold">Full name</th>
//                   <th className="px-4 py-3 font-semibold">Phone</th>
//                   <th className="px-4 py-3 font-semibold">Email</th>
//                   <th className="px-4 py-3 font-semibold">Designation</th>
//                   <th className="px-4 py-3 font-semibold">Zone</th>
//                   <th className="px-4 py-3 font-semibold">KingsPass</th>
//                   <th className="px-4 py-3 font-semibold">
//                     <span className="sr-only">Actions</span>
//                   </th>
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-border">
//                 {rows.map((row) => (
//                   <tr key={row.id} className="hover:bg-muted/30">
//                     <td className="px-4 py-3 font-medium">
//                       {row.title} {row.first_name} {row.surname}
//                     </td>
//                     <td className="px-4 py-3">{row.phone ?? '—'}</td>
//                     <td className="px-4 py-3">{row.email ?? '—'}</td>
//                     <td className="px-4 py-3">{row.designation ?? '—'}</td>
//                     <td className="px-4 py-3">{zoneName.get(row.zone_id) ?? row.zone_name}</td>
//                     <td className="px-4 py-3">
//                       <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${kingspassTone[row.kingspass_status] ?? kingspassTone.not_exported}`}>
//                         {kingspassLabel(row.kingspass_status)}
//                       </span>
//                     </td>
//                     <td className="px-4 py-3 text-right">
//                       {row.kingspass_status === 'pending' ? (
//                         <button
//                           type="button"
//                           disabled={markSuccess.isPending}
//                           onClick={() => markSuccess.mutate(row.id)}
//                           className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted/40 disabled:opacity-50"
//                         >
//                           Mark success
//                         </button>
//                       ) : null}
//                     </td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//           {total > 0 ? (
//             <div className="flex items-center justify-between gap-3 text-sm">
//               <p role="status" className="text-muted-foreground">
//                 {page * PAGE_SIZE + 1}–{lastShown} of {total}
//               </p>
//               <div className="flex gap-2">
//                 <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="rounded-full border border-border px-4 py-1.5 font-semibold disabled:opacity-50">
//                   Previous
//                 </button>
//                 <button type="button" disabled={lastShown >= total} onClick={() => setPage((p) => p + 1)} className="rounded-full border border-border px-4 py-1.5 font-semibold disabled:opacity-50">
//                   Next
//                 </button>
//               </div>
//             </div>
//           ) : null}
//         </>
//       ) : null}
//     </PageContainer>
//   )
// }

import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Download, Loader2, Search } from 'lucide-react'
import { useMemo, useState } from 'react'

import { PageContainer } from '@/components/shared/PageContainer'
import { exportKingsPass } from '@/features/publications/api'
import { setKingspassStatus } from '@/features/kingspass/api'
import { PAGE_SIZE, fetchParticipants, type ParticipantFilters } from '@/features/participants/api'
import { useAuth } from '@/lib/auth-context'
import { supabase } from '@/lib/supabase'

const fieldClass =
  'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'
const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

const kingspassLabel = (status: string) =>
  status === 'success' ? 'Success' : status === 'pending' ? 'Pending' : 'Not exported'

const kingspassTone: Record<string, string> = {
  success: 'bg-emerald-50 text-emerald-700',
  pending: 'bg-sky-50 text-sky-700',
  not_exported: 'bg-slate-100 text-slate-600',
}

export default function KingsPassPage() {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const [zone, setZone] = useState('all')
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [notice, setNotice] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const zones = useQuery({
    queryKey: ['kingspass-zones'],
    queryFn: async () => {
      const { data, error } = await supabase.from('zones').select('id, name').order('name')
      if (error) throw error
      return data
    },
  })

  const filters: ParticipantFilters = {
    search,
    payment: 'paid',
    source: 'all',
    status: 'registered',
    qr: 'all',
    toolsPass: 'all',
    kingspass: 'all',
    zone,
    designation: 'all',
    sort: 'name',
    page,
  }

  const list = useQuery({ queryKey: ['kingspass-delegates', filters], queryFn: () => fetchParticipants(filters), placeholderData: keepPreviousData })

  const rows = list.data?.rows ?? []
  const total = list.data?.total ?? 0
  const lastShown = Math.min((page + 1) * PAGE_SIZE, total)
  const zoneName = useMemo(() => new Map((zones.data ?? []).map((item) => [item.id, item.name])), [zones.data])

  const runExport = useMutation({
    mutationFn: async () => {
      const result = await exportKingsPass({ zoneId: zone === 'all' ? undefined : zone })
      return result
    },
    onSuccess: (result) => {
      if (result.url) window.open(result.url, '_blank', 'noopener,noreferrer')
      setNotice(`Export ready — ${result.total} paid delegate(s) included and marked Pending.`)
      setError(null)
      void queryClient.invalidateQueries({ queryKey: ['kingspass-delegates'] })
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'The export could not be generated.'),
  })

  const markSuccess = useMutation({
    mutationFn: (id: string) => {
      if (!profile?.id) throw new Error('Your administrator session is unavailable.')
      return setKingspassStatus(profile.id, [id], 'success', 'KingsPass processing confirmed by HQ')
    },
    onSuccess: async () => {
      setNotice('Delegate marked as Success.')
      setError(null)
      await queryClient.invalidateQueries({ queryKey: ['kingspass-delegates'] })
    },
    onError: (err) => setError(err instanceof Error ? err.message : 'The status could not be updated.'),
  })

  return (
    <PageContainer className="grid gap-6 py-6 sm:py-10">
      <header>
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">HQ KingsPass</p>
        <h1 className="mt-1 text-2xl font-bold sm:text-3xl">KingsPass Export</h1>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
          Export paid delegates for KingsPass. Exporting marks delegates as Pending only; it does not mean KingsPass processing is complete. Confirm processing here to mark them Success.
        </p>
      </header>

      {notice ? <p role="status" className="rounded-2xl border border-emerald-600/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p> : null}
      {error ? <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}

      <div className="flex flex-wrap items-end gap-2.5">
        <div className="relative w-full sm:w-72">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            type="search"
            aria-label="Search paid delegates"
            placeholder="Search paid delegates"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value)
              setPage(0)
            }}
            className={`${fieldClass} pl-10`}
          />
        </div>
        <select aria-label="Filter by zone" className={`${fieldClass} sm:w-64`} value={zone} onChange={(event) => { setZone(event.target.value); setPage(0) }}>
          <option value="all">All zones</option>
          {(zones.data ?? []).map((item) => (
            <option key={item.id} value={item.id}>
              {item.name}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={runExport.isPending}
          onClick={() => runExport.mutate()}
          className={`inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50 ${focusRing}`}
        >
          {runExport.isPending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Download aria-hidden className="size-4" />}
          Export CSV
        </button>
      </div>

      {list.isError ? <p role="alert" className="text-sm text-destructive">Paid delegates could not be loaded.</p> : null}
      {list.isPending ? <p className="text-sm text-muted-foreground">Loading paid delegates…</p> : null}
      {list.data && rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No paid delegates match these filters.</p>
      ) : null}

      {rows.length > 0 ? (
        <>
          <div className="overflow-x-auto rounded-2xl border border-border bg-white/80">
            <table className="w-full min-w-[52rem] text-left text-sm">
              <thead className="bg-secondary text-xs text-muted-foreground">
                <tr>
                  <th className="px-4 py-3 font-semibold">Full name</th>
                  <th className="px-4 py-3 font-semibold">Phone</th>
                  <th className="px-4 py-3 font-semibold">KingsChat username</th>
                  <th className="px-4 py-3 font-semibold">Designation</th>
                  <th className="px-4 py-3 font-semibold">Zone</th>
                  <th className="px-4 py-3 font-semibold">KingsPass</th>
                  <th className="px-4 py-3 font-semibold">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-muted/30">
                    <td className="px-4 py-3 font-medium">
                      {row.title} {row.first_name} {row.surname}
                    </td>
                    <td className="px-4 py-3">{row.phone ?? '—'}</td>
                    <td className="px-4 py-3">{row.kingschat_username ?? '—'}</td>
                    <td className="px-4 py-3">{row.designation ?? '—'}</td>
                    <td className="px-4 py-3">{zoneName.get(row.zone_id) ?? row.zone_name}</td>
                    <td className="px-4 py-3">
                      <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${kingspassTone[row.kingspass_status] ?? kingspassTone.not_exported}`}>
                        {kingspassLabel(row.kingspass_status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {row.kingspass_status === 'pending' ? (
                        <button
                          type="button"
                          disabled={markSuccess.isPending}
                          onClick={() => markSuccess.mutate(row.id)}
                          className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted/40 disabled:opacity-50"
                        >
                          Mark success
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {total > 0 ? (
            <div className="flex items-center justify-between gap-3 text-sm">
              <p role="status" className="text-muted-foreground">
                {page * PAGE_SIZE + 1}–{lastShown} of {total}
              </p>
              <div className="flex gap-2">
                <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="rounded-full border border-border px-4 py-1.5 font-semibold disabled:opacity-50">
                  Previous
                </button>
                <button type="button" disabled={lastShown >= total} onClick={() => setPage((p) => p + 1)} className="rounded-full border border-border px-4 py-1.5 font-semibold disabled:opacity-50">
                  Next
                </button>
              </div>
            </div>
          ) : null}
        </>
      ) : null}
    </PageContainer>
  )
}