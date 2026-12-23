// import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
// import { Check, CheckCircle2, Download, KeyRound, Loader2, Search } from 'lucide-react'
// import { useCallback, useEffect, useMemo, useState } from 'react'

// import { Checkbox } from '@/components/ui/checkbox'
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
// const passStatusLabel = (status: string) =>
//   status === 'approved' ? 'Approved' : status === 'activated' ? 'Activated' : status === 'failed' ? 'Failed' : 'Pending approval'
// const passStatusTone: Record<string, string> = {
//   activated: 'bg-emerald-50 text-emerald-700',
//   approved: 'bg-sky-50 text-sky-700',
//   failed: 'bg-rose-50 text-rose-700',
//   pending: 'bg-slate-100 text-slate-600',
// }

// export default function KingsPassPage() {
//   const { profile } = useAuth()
//   const queryClient = useQueryClient()
//   const [activeTab, setActiveTab] = useState<'kingspass' | 'toolspass'>('kingspass')

//   const [zone, setZone] = useState('all')
//   const [search, setSearch] = useState('')
//   const [page, setPage] = useState(0)
//   const [notice, setNotice] = useState<string | null>(null)
//   const [error, setError] = useState<string | null>(null)
//   const [delayUntil, setDelayUntil] = useState('')
//   const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
//   const [selectAll, setSelectAll] = useState(false)

//   const [tpSelected, setTpSelected] = useState<Set<string>>(new Set())
//   const [availableAt, setAvailableAt] = useState('')
//   const [tpNotice, setTpNotice] = useState<string | null>(null)
//   const [tpError, setTpError] = useState<string | null>(null)

//   const zones = useQuery({
//     queryKey: ['kingspass-zones'],
//     queryFn: async () => {
//       const { data, error } = await supabase.from('zones').select('id, name').order('name')
//       if (error) throw error
//       return data
//     },
//   })

//   const filters: ParticipantFilters = {
//     search, payment: 'paid', source: 'all', status: 'registered', qr: 'all', toolsPass: 'all',
//     kingspass: 'all', zone, designation: 'all', sort: 'name', page,
//   }

//   const list = useQuery({
//     queryKey: ['kingspass-delegates', filters],
//     queryFn: () => fetchParticipants(filters),
//     placeholderData: keepPreviousData,
//   })

//   const rows = list.data?.rows ?? []
//   const total = list.data?.total ?? 0
//   const lastShown = Math.min((page + 1) * PAGE_SIZE, total)
//   const zoneName = useMemo(() => new Map((zones.data ?? []).map((item) => [item.id, item.name])), [zones.data])

//   const allRowsSelected = rows.length > 0 && rows.every((row) => selectedIds.has(row.id))

//   useEffect(() => {
//     const channel = supabase
//       .channel('kingspass-realtime')
//       .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'registrations', filter: 'kingspass_status' }, () => {
//         void queryClient.invalidateQueries({ queryKey: ['kingspass-delegates'] })
//       })
//       .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'registrations', filter: 'payment_status' }, () => {
//         void queryClient.invalidateQueries({ queryKey: ['kingspass-delegates'] })
//       })
//       .subscribe()
//     return () => { supabase.removeChannel(channel) }
//   }, [queryClient])

//   const toggleSelect = useCallback((id: string) => {
//     setSelectedIds((prev) => {
//       const next = new Set(prev)
//       if (next.has(id)) next.delete(id)
//       else next.add(id)
//       return next
//     })
//   }, [])

//   const toggleSelectAll = useCallback(() => {
//     if (allRowsSelected) { setSelectedIds(new Set()); setSelectAll(false) }
//     else { setSelectedIds(new Set(rows.map((row) => row.id))); setSelectAll(true) }
//   }, [rows, allRowsSelected])

//   const clearSelection = useCallback(() => { setSelectedIds(new Set()); setSelectAll(false) }, [])

//   const runExport = useMutation({
//     mutationFn: async () => exportKingsPass({ zoneId: zone === 'all' ? undefined : zone }),
//     onSuccess: (result) => {
//       if (result.url) window.open(result.url, '_blank', 'noopener,noreferrer')
//       setNotice(`Export ready — ${result.total} paid delegate(s) included and marked Pending.`)
//       setError(null)
//       clearSelection()
//       void queryClient.invalidateQueries({ queryKey: ['kingspass-delegates'] })
//     },
//     onError: (err) => setError(err instanceof Error ? err.message : 'The export could not be generated.'),
//   })

//   const bulkUpdate = useMutation({
//     mutationFn: async ({ status, note }: { status: 'pending' | 'success'; note?: string }) => {
//       if (!profile?.id) throw new Error('Your administrator session is unavailable.')
//       if (selectedIds.size === 0) throw new Error('Select at least one delegate.')
//       return setKingspassStatus(profile.id, [...selectedIds], status, note)
//     },
//     onSuccess: (_, { status }) => {
//       const count = selectedIds.size
//       const label = status === 'success' ? 'activated' : 'approved'
//       setNotice(`${count} delegate(s) ${label}.`)
//       setError(null)
//       clearSelection()
//       void queryClient.invalidateQueries({ queryKey: ['kingspass-delegates'] })
//     },
//     onError: (err) => setError(err instanceof Error ? err.message : 'The update could not be completed.'),
//   })

//   const tpDelegates = useQuery({
//     queryKey: ['tools-pass-paid-delegates'],
//     queryFn: async () => {
//       const { data, error } = await supabase
//         .from('registrations')
//         .select('id,first_name,surname,designation,zone_id,payment_confirmed_at')
//         .eq('registration_status', 'registered')
//         .eq('payment_status', 'paid')
//         .order('surname')
//         .order('first_name')
//       if (error) throw error
//       const ids = (data ?? []).map((row) => row.id)
//       const [zonesResult, passResult] = await Promise.all([
//         supabase.from('zones').select('id,name'),
//         ids.length ? supabase.from('tools_pass_records').select('registration_id,status,activation_available_at').in('registration_id', ids) : Promise.resolve({ data: [], error: null }),
//       ])
//       if (zonesResult.error) throw zonesResult.error
//       if (passResult.error) throw passResult.error
//       const zoneMap = new Map((zonesResult.data ?? []).map((zone) => [zone.id, zone.name]))
//       const passMap = new Map((passResult.data ?? []).map((pass) => [pass.registration_id, pass]))
//       return (data ?? []).map((row) => ({
//         ...row,
//         zoneName: zoneMap.get(row.zone_id) ?? 'Unknown zone',
//         passStatus: passMap.get(row.id)?.status ?? 'pending',
//         activationAvailableAt: passMap.get(row.id)?.activation_available_at ?? null,
//       }))
//     },
//   })

//   const tpApprove = useMutation({
//     mutationFn: async () => {
//       if (!profile?.id) throw new Error('Your administrator session is unavailable.')
//       if (!tpSelected.size) throw new Error('Select at least one paid delegate.')
//       const date = availableAt ? new Date(availableAt).toISOString() : null
//       const { data, error } = await supabase.rpc('tools_pass_approve', {
//         p_actor_id: profile.id,
//         p_registration_ids: [...tpSelected],
//         p_activation_available_at: date,
//       })
//       if (error) throw error
//       return data
//     },
//     onSuccess: async (count) => {
//       setTpNotice(`${count} paid delegate(s) approved for Kings Pass tracking.`)
//       setTpError(null)
//       setTpSelected(new Set())
//       await queryClient.invalidateQueries({ queryKey: ['tools-pass-paid-delegates'] })
//     },
//     onError: (mutationError) => setTpError(mutationError instanceof Error ? mutationError.message : 'Kings Pass approval failed.'),
//   })

//   const tpActivate = useMutation({
//     mutationFn: async () => {
//       if (!profile?.id) throw new Error('Your administrator session is unavailable.')
//       if (!tpSelected.size) throw new Error('Select at least one approved delegate.')
//       const { data, error } = await supabase.rpc('tools_pass_activate', {
//         p_actor_id: profile.id,
//         p_registration_ids: [...tpSelected],
//       })
//       if (error) throw error
//       return data
//     },
//     onSuccess: async (count) => {
//       setTpNotice(`${count} approved delegate(s) marked activated. This is a tracking update; no external Kings Pass API is currently configured.`)
//       setTpError(null)
//       setTpSelected(new Set())
//       await queryClient.invalidateQueries({ queryKey: ['tools-pass-paid-delegates'] })
//     },
//     onError: (mutationError) => setTpError(mutationError instanceof Error ? mutationError.message : 'Kings Pass activation failed.'),
//   })

//   const selectedCount = selectedIds.size
//   const canActivate = selectedCount > 0

//   return (
//     <PageContainer className="grid gap-6 py-6 sm:py-10">
//       <header>
//         <p className="text-sm font-semibold uppercase tracking-widest text-primary">HQ Kings Pass</p>
//         <h1 className="mt-1 text-2xl font-bold sm:text-3xl">Kings Pass & Tools Pass</h1>
//         <p className="mt-2 max-w-3xl text-sm leading-6 text-muted-foreground">
//           Export paid delegates for Kings Pass and manage Tools Pass activation — all in one place.
//         </p>
//       </header>

//       <div className="flex items-center gap-1 rounded-xl border border-border bg-muted/40 p-1">
//         <button type="button" onClick={() => setActiveTab('kingspass')}
//           className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${activeTab === 'kingspass' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted/60'}`}>
//           Kings Pass Export
//         </button>
//         <button type="button" onClick={() => setActiveTab('toolspass')}
//           className={`flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${activeTab === 'toolspass' ? 'bg-primary text-primary-foreground shadow-sm' : 'text-muted-foreground hover:bg-muted/60'}`}>
//           Tools Pass Activation
//         </button>
//       </div>

//       {activeTab === 'kingspass' && (
//         <div className="grid gap-6">
//           {notice ? <p role="status" className="rounded-2xl border border-emerald-600/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{notice}</p> : null}
//           {error ? <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{error}</p> : null}

//           {canActivate ? (
//             <div className="rounded-2xl border border-border bg-muted/50 p-4 flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
//               <div className="flex items-center gap-3">
//                 <span className="text-sm font-medium text-muted-foreground">{selectedCount} delegate(s) selected</span>
//                 <button type="button" onClick={clearSelection} className="text-xs font-semibold text-primary underline underline-offset-4 hover:opacity-80">Clear selection</button>
//               </div>
//               <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto">
//                 <div className="flex items-center gap-2">
//                   <label className="text-xs font-medium text-muted-foreground whitespace-nowrap">Delay activation until</label>
//                   <input type="datetime-local" value={delayUntil} onChange={(e) => setDelayUntil(e.target.value)}
//                     className="h-9 rounded-xl border border-input bg-background px-2 text-sm outline-none focus:ring-2 focus:ring-primary" min={new Date().toISOString().slice(0, 16)} />
//                 </div>
//                 <button type="button" disabled={bulkUpdate.isPending} onClick={() => bulkUpdate.mutate({ status: 'pending', note: delayUntil ? `Approved for Kings Pass; delayed activation until ${delayUntil}.` : 'Approved for Kings Pass by HQ.' })}
//                   className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
//                   {bulkUpdate.isPending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Check className="size-4" />}
//                   Approve selected
//                 </button>
//                 <button type="button" disabled={bulkUpdate.isPending} onClick={() => bulkUpdate.mutate({ status: 'success', note: 'Kings Pass activation confirmed by HQ.' })}
//                   className="inline-flex h-11 items-center gap-2 rounded-full bg-emerald-600 px-5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
//                   {bulkUpdate.isPending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Check className="size-4" />}
//                   Mark activated
//                 </button>
//               </div>
//             </div>
//           ) : null}

//           <div className="flex flex-wrap items-end gap-2.5">
//             <div className="relative w-full sm:w-72">
//               <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
//               <input type="search" aria-label="Search paid delegates" placeholder="Search paid delegates" value={search}
//                 onChange={(e) => { setSearch(e.target.value); setPage(0) }} className={`${fieldClass} pl-10`} />
//             </div>
//             <select aria-label="Filter by zone" className={`${fieldClass} sm:w-64`} value={zone} onChange={(e) => { setZone(e.target.value); setPage(0) }}>
//               <option value="all">All zones</option>
//               {(zones.data ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
//             </select>
//             <button type="button" disabled={runExport.isPending} onClick={() => runExport.mutate()}
//               className={`inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50 ${focusRing}`}>
//               {runExport.isPending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Download aria-hidden className="size-4" />}
//               Export CSV
//             </button>
//           </div>

//           {list.isError ? <p role="alert" className="text-sm text-destructive">Paid delegates could not be loaded.</p> : null}
//           {list.isPending ? <p className="text-sm text-muted-foreground">Loading paid delegates…</p> : null}
//           {list.data && rows.length === 0 ? <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No paid delegates are available.</p> : null}

//           {rows.length > 0 ? (
//             <>
//               <div className="overflow-x-auto rounded-2xl border border-border bg-white/80">
//                 <table className="w-full min-w-[72rem] text-left text-sm">
//                   <thead className="bg-secondary text-xs text-muted-foreground">
//                     <tr>
//                       <th className="px-4 py-3"><Checkbox checked={selectAll} onCheckedChange={toggleSelectAll} aria-label="Select all" /></th>
//                       <th className="px-4 py-3 font-semibold">Full name</th>
//                       <th className="px-4 py-3 font-semibold">Phone</th>
//                       <th className="px-4 py-3 font-semibold">Email</th>
//                       <th className="px-4 py-3 font-semibold">Designation</th>
//                       <th className="px-4 py-3 font-semibold">Zone</th>
//                       <th className="px-4 py-3 font-semibold">Kings Pass</th>
//                       <th className="px-4 py-3 font-semibold"><span className="sr-only">Actions</span></th>
//                     </tr>
//                   </thead>
//                   <tbody className="divide-y divide-border">
//                     {rows.map((row) => {
//                       const isSelected = selectedIds.has(row.id)
//                       return (
//                         <tr key={row.id} className={`hover:bg-muted/30 ${isSelected ? 'bg-primary/5' : ''}`}>
//                           <td className="px-4 py-3"><Checkbox checked={isSelected} onCheckedChange={() => toggleSelect(row.id)} aria-label={`Select ${row.first_name} ${row.surname}`} /></td>
//                           <td className="px-4 py-3 font-medium">{row.title} {row.first_name} {row.surname}</td>
//                           <td className="px-4 py-3">{row.phone ?? '—'}</td>
//                           <td className="px-4 py-3">{row.email ?? '—'}</td>
//                           <td className="px-4 py-3">{row.designation ?? '—'}</td>
//                           <td className="px-4 py-3">{zoneName.get(row.zone_id) ?? row.zone_name}</td>
//                           <td className="px-4 py-3">
//                             <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${kingspassTone[row.kingspass_status] ?? kingspassTone.not_exported}`}>
//                               {kingspassLabel(row.kingspass_status)}
//                             </span>
//                           </td>
//                           <td className="px-4 py-3 text-right">
//                             {row.kingspass_status === 'pending' ? (
//                               <button type="button" disabled={bulkUpdate.isPending} onClick={() => bulkUpdate.mutate({ status: 'success', note: 'Kings Pass activation confirmed by HQ.' })}
//                                 className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold hover:bg-muted/40 disabled:opacity-50">Mark activated</button>
//                             ) : null}
//                           </td>
//                         </tr>
//                       )
//                     })}
//                   </tbody>
//                 </table>
//               </div>
//               {total > 0 ? (
//                 <div className="flex items-center justify-between gap-3 text-sm">
//                   <p role="status" className="text-muted-foreground">{page * PAGE_SIZE + 1}–{lastShown} of {total}</p>
//                   <div className="flex gap-2">
//                     <button type="button" disabled={page === 0} onClick={() => setPage((p) => p - 1)} className="rounded-full border border-border px-4 py-1.5 font-semibold disabled:opacity-50">Previous</button>
//                     <button type="button" disabled={lastShown >= total} onClick={() => setPage((p) => p + 1)} className="rounded-full border border-border px-4 py-1.5 font-semibold disabled:opacity-50">Next</button>
//                   </div>
//                 </div>
//               ) : null}
//             </>
//           ) : null}
//         </div>
//       )}

//       {activeTab === 'toolspass' && (
//         <div className="grid gap-6">
//           {tpNotice ? <p role="status" className="rounded-2xl border border-emerald-600/20 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{tpNotice}</p> : null}
//           {tpError ? <p role="alert" className="rounded-2xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive">{tpError}</p> : null}

//           <section className="flex flex-wrap items-end gap-3 rounded-2xl border border-border bg-white/80 p-4">
//             <label className="grid gap-1.5 text-sm font-medium">
//               Delay activation until
//               <input type="datetime-local" className={fieldClass} value={availableAt} onChange={(e) => setAvailableAt(e.target.value)} />
//             </label>
//             <button type="button" disabled={tpApprove.isPending} onClick={() => tpApprove.mutate()}
//               className={`inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground disabled:opacity-50 ${focusRing}`}>
//               {tpApprove.isPending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <KeyRound aria-hidden className="size-4" />}
//               Approve selected
//             </button>
//             <button type="button" disabled={tpActivate.isPending} onClick={() => tpActivate.mutate()}
//               className={`inline-flex h-11 items-center gap-2 rounded-full border border-border px-5 text-sm font-semibold disabled:opacity-50 ${focusRing}`}>
//               {tpActivate.isPending ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <CheckCircle2 aria-hidden className="size-4" />}
//               Mark activated
//             </button>
//           </section>

//           {tpDelegates.isPending ? <p className="text-sm text-muted-foreground">Loading paid delegates…</p> : null}
//           {tpDelegates.isError ? <p role="alert" className="text-sm text-destructive">Paid delegates could not be loaded.</p> : null}
//           {tpDelegates.data?.length === 0 ? <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">No paid delegates are available.</p> : null}
//           {tpDelegates.data?.length ? (
//             <div className="overflow-x-auto rounded-2xl border border-border bg-white/80">
//               <table className="w-full min-w-[44rem] text-left text-sm">
//                 <thead className="bg-secondary text-xs text-muted-foreground">
//                   <tr>
//                     <th className="px-4 py-3"><span className="sr-only">Select</span></th>
//                     <th className="px-4 py-3 font-semibold">Delegate</th>
//                     <th className="px-4 py-3 font-semibold">Zone</th>
//                     <th className="px-4 py-3 font-semibold">Category</th>
//                     <th className="px-4 py-3 font-semibold">Kings Pass status</th>
//                   </tr>
//                 </thead>
//                 <tbody className="divide-y divide-border">
//                   {tpDelegates.data.map((row) => (
//                     <tr key={row.id}>
//                       <td className="px-4 py-3">
//                         <input type="checkbox" className="size-4 accent-primary" checked={tpSelected.has(row.id)}
//                           onChange={(e) => setTpSelected((current) => {
//                             const next = new Set(current)
//                             if (e.target.checked) next.add(row.id)
//                             else next.delete(row.id)
//                             return next
//                           })} />
//                       </td>
//                       <td className="px-4 py-3 font-medium">{row.first_name} {row.surname}</td>
//                       <td className="px-4 py-3">{row.zoneName}</td>
//                       <td className="px-4 py-3 text-muted-foreground">{row.designation ?? '—'}</td>
//                       <td className="px-4 py-3">
//                         <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${passStatusTone[row.passStatus] ?? passStatusTone.pending}`}>
//                           {passStatusLabel(row.passStatus)}
//                         </span>
//                       </td>
//                     </tr>
//                   ))}
//                 </tbody>
//               </table>
//             </div>
//           ) : null}
//         </div>
//       )}
//     </PageContainer>
//   )
// }


import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { CheckCircle2, ChevronDown, Download, RefreshCw, Search, Send, CheckCheck, Users, X, Zap } from 'lucide-react'
import { useEffect, useMemo, useState, useSyncExternalStore } from 'react'

import { PageContainer } from '@/components/shared/PageContainer'
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { KINGSPASS_API_CONNECTED, fetchIssuances, issueKingsPasses, setKingspassStatus } from '@/features/kingspass/api'
import { DelegatePanel } from '@/features/kingspass/DelegatePanel'
import { KingsPassStatStrip } from '@/features/kingspass/KingsPassStatStrip'
import { KingsPassTable } from '@/features/kingspass/KingsPassTable'
import { RecentActivity } from '@/features/kingspass/RecentActivity'
import { STATUS, toPassRow, type Issuance, type PassRow, type PassStatus } from '@/features/kingspass/status'
import { fetchAllDelegates, type DelegateFilters } from '@/features/participants/delegatesApi'
import { ActionMenu } from '@/features/participants/hq/ActionMenu'
import { Pagination } from '@/features/participants/hq/Pagination'
import { PAGE_SIZES } from '@/features/participants/hq/filterState'
import { exportKingsPass } from '@/features/publications/api'
import { useAuth } from '@/lib/auth-context'
import { supabase } from '@/lib/supabase'

// Registered delegates whose fee has been paid
const FILTERS: DelegateFilters = {
  search: '', payment: 'paid', source: 'all', status: 'registered', qr: 'all', toolsPass: 'all',
  kingspass: 'all', zone: 'all', designation: 'all', age: 'all', from: '', to: '', sort: 'name', page: 0, pageSize: 1000,
}
const TABS: ('all' | PassStatus)[] = ['all', 'issued', 'pending', 'failed', 'attention']
const control = 'h-10 rounded-xl border border-border bg-white px-3 text-sm'
const action = 'inline-flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold disabled:opacity-50'

const wideQuery = '(min-width: 1280px)'
/** The slider docks beside the list on wide screens and slides over it on smaller ones. */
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

export default function KingsPassPage() {
  const { profile } = useAuth()
  const wide = useIsWide()
  const queryClient = useQueryClient()
  const [tab, setTab] = useState<'all' | PassStatus>('all')
  const [search, setSearch] = useState('')
  const [zone, setZone] = useState('all')
  const [designation, setDesignation] = useState('all')
  const [page, setPage] = useState(0)
  const [pageSize, setPageSize] = useState<number>(PAGE_SIZES[0])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [openId, setOpenId] = useState<string | null>(null)
  const [message, setMessage] = useState<{ text: string; bad?: boolean } | null>(null)

  const delegates = useQuery({ queryKey: ['kingspass-delegates'], queryFn: () => fetchAllDelegates(FILTERS) })
  const issuances = useQuery({ queryKey: ['kingspass-issuances'], queryFn: fetchIssuances, retry: false })

  const refresh = () => {
    void queryClient.invalidateQueries({ queryKey: ['kingspass-delegates'] })
    void queryClient.invalidateQueries({ queryKey: ['kingspass-issuances'] })
  }

  useEffect(() => {
    const channel = supabase
      .channel('kingspass-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'registrations' }, () => {
        void queryClient.invalidateQueries({ queryKey: ['kingspass-delegates'] })
      })
      .subscribe()
    return () => void supabase.removeChannel(channel)
  }, [queryClient])

  const log = useMemo(() => issuances.data ?? [], [issuances.data])
  const rows = useMemo(() => {
    const latest = new Map<string, Issuance>()
    for (const item of log) if (!latest.has(item.registration_id)) latest.set(item.registration_id, item)
    return (delegates.data ?? []).map((d) => toPassRow(d, latest.get(d.id)))
  }, [delegates.data, log])

  const count = (key: 'all' | PassStatus) => (key === 'all' ? rows.length : rows.filter((r) => r.pass === key).length)
  const term = search.trim().toLowerCase()
  const filtered = rows.filter(
    (r) =>
      (tab === 'all' || r.pass === tab) &&
      (zone === 'all' || r.zone_id === zone) &&
      (designation === 'all' || r.designation === designation) &&
      (!term || [r.first_name, r.surname, `${r.first_name} ${r.surname}`, r.email, r.phone, r.kingschat_username].some((v) => v?.toLowerCase().includes(term))),
  )
  const safePage = Math.min(page, Math.max(Math.ceil(filtered.length / pageSize) - 1, 0))
  const visible = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize)
  const selectable = filtered.filter((r) => r.pass !== 'issued')
  const chosen = rows.filter((r) => selected.has(r.id) && r.pass !== 'issued')
  const allChosen = selectable.length > 0 && selectable.every((r) => selected.has(r.id))
  const zones = [...new Map(rows.map((r) => [r.zone_id, r.zone_name]))].sort((a, b) => a[1].localeCompare(b[1]))
  const designations = [...new Set(rows.flatMap((r) => r.designation ?? []))].sort()
  const names = new Map(rows.map((r) => [r.id, `${r.first_name} ${r.surname}`]))
  const open = rows.find((r) => r.id === openId)

  const run = useMutation({
    mutationFn: async ({ targets, manual }: { targets: PassRow[]; manual?: boolean }) => {
      if (!profile?.id) throw new Error('Your administrator session is unavailable.')
      if (manual) {
        await setKingspassStatus(profile.id, targets.map((t) => t.id), 'success', 'Marked as issued by HQ.')
        return `${targets.length} delegate(s) marked as issued.`
      }
      // Delegates with missing details are held back until they are fixed
      const ready = targets.filter((t) => t.pass !== 'attention')
      if (!ready.length) throw new Error('Fix the missing details before issuing.')
      const result = await issueKingsPasses(profile.id, ready)
      return `${result.issued} issued, ${result.failed} failed, ${targets.length - ready.length} skipped.`
    },
    onMutate: () => setMessage(null),
    onSuccess: (text) => { setMessage({ text }); setSelected(new Set()) },
    onError: (err) => setMessage({ text: err.message, bad: true }),
    onSettled: refresh,
  })

  const exportCsv = useMutation({
    mutationFn: () => exportKingsPass({ zoneId: zone === 'all' ? undefined : zone }),
    onSuccess: (result) => {
      if (result.url) window.open(result.url, '_blank', 'noopener,noreferrer')
      setMessage({ text: `Export ready with ${result.total} delegate(s).` })
      refresh()
    },
    onError: (err) => setMessage({ text: err.message, bad: true }),
  })

  const toggle = (id: string) => {
    const next = new Set(selected)
    if (!next.delete(id)) next.add(id)
    setSelected(next)
  }
  const reset = () => { setPage(0); setSelected(new Set()) }
  const panel = open && (
    <DelegatePanel
      key={open.id}
      delegate={open}
      attempts={log.filter((i) => i.registration_id === open.id)}
      busy={run.isPending}
      onSaved={refresh}
      onIssue={() => run.mutate({ targets: [open] })}
      onMarkIssued={() => run.mutate({ targets: [open], manual: true })}
    />
  )

  return (
    <PageContainer className="max-w-[100rem] py-6">
      <div className={wide && open ? 'grid grid-cols-[minmax(0,1fr)_20rem] items-start gap-5' : 'grid grid-cols-[minmax(0,1fr)] gap-4'}>
        <div className="grid min-w-0 content-start gap-4">
          <header className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold">Kings Pass management</h1>
              <p className="text-sm text-muted-foreground">Issue Kings Passes to paid delegates and resolve errors.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
              <span className={`rounded-full px-3 py-1 font-semibold ${KINGSPASS_API_CONNECTED ? STATUS.issued.tone : STATUS.pending.tone}`}>{KINGSPASS_API_CONNECTED ? 'API connected' : 'API not connected'}</span>
              {delegates.dataUpdatedAt > 0 && <span>Last synced {new Date(delegates.dataUpdatedAt).toLocaleTimeString()}</span>}
              <button type="button" onClick={refresh} className={`${action} border border-border bg-white text-foreground`}><RefreshCw className={`size-4 ${delegates.isFetching ? 'animate-spin' : ''}`} />Sync now</button>
            </div>
          </header>

          <KingsPassStatStrip count={(key) => (delegates.data ? count(key) : undefined)} />

          {message && <p role={message.bad ? 'alert' : 'status'} className={`rounded-xl px-4 py-3 text-sm ${message.bad ? STATUS.failed.tone : STATUS.issued.tone}`}>{message.text}</p>}
          {issuances.isError && <p role="alert" className={`rounded-xl px-4 py-3 text-sm ${STATUS.failed.tone}`}>The issuance log could not be loaded. Check that the Kings Pass migration has been applied.</p>}

          <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white">
            <div className="grid gap-3 p-3 sm:p-4">
              <div role="group" aria-label="Filter by status" className="flex gap-2 overflow-x-auto">
                {TABS.map((key) => {
                  const Icon = key === 'all' ? Users : STATUS[key].icon
                  const color = { all: 'text-blue-600', issued: 'text-emerald-600', pending: 'text-amber-600', failed: 'text-rose-600', attention: 'text-violet-600' }[key]
                  return (
                  <button key={key} type="button" aria-pressed={tab === key} onClick={() => { setTab(key); reset() }} className={`inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border px-4 text-sm font-semibold ${tab === key ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-muted/40'}`}>
                    <Icon aria-hidden className={`size-4 ${tab === key ? '' : color}`} />
                    {key === 'all' ? 'All Delegates' : STATUS[key].label} ({count(key).toLocaleString()})
                  </button>
                  )
                })}
              </div>

              <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap">
                <label className={`${control} col-span-2 flex items-center gap-2 sm:min-w-56 sm:flex-1`}>
                  <Search aria-hidden className="size-4 shrink-0 text-muted-foreground" />
                  <input type="search" aria-label="Search delegates" placeholder="Search name, email, phone or username" value={search} onChange={(e) => { setSearch(e.target.value); reset() }} className="w-full min-w-0 outline-none" />
                </label>
                <select aria-label="Zone" value={zone} onChange={(e) => { setZone(e.target.value); reset() }} className={`${control} min-w-0 sm:max-w-48`}>
                  <option value="all">All Zones</option>
                  {zones.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </select>
                <select aria-label="Designation" value={designation} onChange={(e) => { setDesignation(e.target.value); reset() }} className={`${control} min-w-0 sm:max-w-48`}>
                  <option value="all">All Designations</option>
                  {designations.map((name) => <option key={name}>{name}</option>)}
                </select>
                <select aria-label="Status" value={tab} onChange={(e) => { setTab(e.target.value as typeof tab); reset() }} className={`${control} min-w-0`}>
                  {TABS.map((key) => <option key={key} value={key}>{key === 'all' ? 'All Statuses' : STATUS[key].label}</option>)}
                </select>
                <button type="button" disabled={exportCsv.isPending} onClick={() => exportCsv.mutate()} className={`${action} justify-center border border-border bg-white text-primary`}><Download className="size-4" />Export CSV</button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <ActionMenu
                  label="Bulk actions"
                  align="start"
                  disabled={!chosen.length || run.isPending}
                  trigger={<><Zap aria-hidden className="size-4" />{run.isPending ? 'Working…' : 'Bulk Issue Kings Passes'}<ChevronDown aria-hidden className="size-4" /></>}
                  triggerClassName={`${action} rounded-xl bg-primary text-primary-foreground`}
                  actions={[
                    { label: 'Issue selected', icon: Send, onSelect: () => run.mutate({ targets: chosen }) },
                    { label: 'Mark selected as issued', icon: CheckCheck, onSelect: () => run.mutate({ targets: chosen, manual: true }) },
                  ]}
                />
                {chosen.length > 0 && <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${STATUS.issued.tone}`}><CheckCircle2 aria-hidden className="size-3.5" />{chosen.length} eligible selected</span>}
                <a href="#issuance-activity" className="text-sm font-semibold text-primary">View Activity →</a>
              </div>
            </div>

            <KingsPassTable
              rows={visible}
              start={safePage * pageSize + 1}
              selected={selected}
              openId={openId}
              allChosen={allChosen}
              busy={run.isPending}
              onToggleAll={() => setSelected(allChosen ? new Set() : new Set(selectable.map((r) => r.id)))}
              onToggle={toggle}
              onView={setOpenId}
              onIssue={(r) => run.mutate({ targets: [r] })}
              onMarkIssued={(r) => run.mutate({ targets: [r], manual: true })}
            />
            {!visible.length && <p className="p-8 text-center text-sm text-muted-foreground">{delegates.isPending ? 'Loading delegates…' : delegates.isError ? 'Delegates could not be loaded. Try Sync now.' : 'No delegates match this view.'}</p>}
            <Pagination page={safePage} pageSize={pageSize} total={filtered.length} onPage={setPage} onPageSize={(size) => { setPageSize(size); setPage(0) }} />
          </section>

          <RecentActivity log={log} names={names} onOpen={setOpenId} />
        </div>

        {wide && open && (
          <aside aria-label="Delegate details" className="sticky top-18 max-h-[calc(100svh-5.5rem)] overflow-y-auto rounded-2xl border border-border bg-white p-4">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-semibold">Delegate Details</h2>
              <button type="button" aria-label="Close details" onClick={() => setOpenId(null)} className="rounded-full p-1.5 hover:bg-muted"><X className="size-4" /></button>
            </div>
            {panel}
          </aside>
        )}
        <Sheet open={!wide && Boolean(open)} onOpenChange={(isOpen) => (isOpen ? undefined : setOpenId(null))}>
          {/* z-60 sits above the phone tab bar */}
          <SheetContent side="right" className="z-60 w-full overflow-y-auto bg-white sm:max-w-md">
            <SheetHeader>
              <SheetTitle>Delegate Details</SheetTitle>
            </SheetHeader>
            <div className="px-4 pb-8">{panel}</div>
          </SheetContent>
        </Sheet>
      </div>
    </PageContainer>
  )
}