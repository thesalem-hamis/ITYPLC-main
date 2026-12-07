// import { useEffect, useMemo, useRef, useState } from 'react'
// import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
// import { Check, Copy, Loader2, X } from 'lucide-react'

// import { PageContainer } from '@/components/shared/PageContainer'
// import { GlassCard } from '@/components/shared/GlassCard'
// import { Input } from '@/components/forms/controls'
// import {
//   ZONES_QUERY_KEY,
//   fetchZoneAnalytics,
//   fetchZoneHistory,
//   fetchZoneStaff,
//   fetchZones,
//   inviteZoneStaff,
//   setZoneStaffActive,
//   updateZoneStaff,
//   type ZoneAnalytics,
//   type ZoneRow,
// } from '@/features/zones/api'
// import { useAuth } from '@/lib/auth-context'

// const inputClassName =
//   'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground shadow-sm outline-none transition-all placeholder:text-muted-foreground/65 hover:border-primary/50 focus:border-primary focus:ring-4 focus:ring-primary/10 dark:border-white/15 dark:bg-white/[0.045] dark:text-white dark:placeholder:text-white/40 disabled:cursor-not-allowed disabled:opacity-60'

// const primaryButton =
//   'inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60'

// const glassButton =
//   'inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-white/60 px-5 text-sm font-semibold hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60'

// function formatDate(value: string | null): string {
//   if (!value) return '—'
//   return new Date(value).toLocaleString()
// }

// function CodeBox({ code }: { code: string }) {
//   const [copied, setCopied] = useState(false)
//   return (
//     <div className="mt-3 flex items-start gap-2 rounded-xl border border-border bg-muted/40 p-3">
//       <code className="min-w-0 flex-1 break-all text-sm font-semibold">{code}</code>
//       <button
//         type="button"
//         className={glassButton + ' h-9 shrink-0 px-3'}
//         onClick={async () => {
//           await navigator.clipboard.writeText(code)
//           setCopied(true)
//           setTimeout(() => setCopied(false), 1500)
//         }}
//       >
//         {copied ? <Check size={15} aria-hidden /> : <Copy size={15} aria-hidden />}
//         {copied ? 'Copied' : 'Copy'}
//       </button>
//     </div>
//   )
// }

// function AnalyticsStats({ analytics }: { analytics: ZoneAnalytics }) {
//   const stats = [
//     { label: 'Registered', value: analytics.total_registered },
//     { label: 'Paid', value: analytics.paid },
//     { label: 'Unpaid', value: analytics.unpaid },
//     { label: 'Zone managers', value: analytics.zone_managers },
//     { label: 'Cell leaders', value: analytics.cell_leaders },
//     { label: 'Pending', value: analytics.pending },
//   ]
//   return (
//     <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
//       {stats.map((stat) => (
//         <div key={stat.label} className="rounded-xl bg-muted/40 px-4 py-3">
//           <dt className="text-xs text-muted-foreground">{stat.label}</dt>
//           <dd className="mt-1 font-display text-xl font-bold tabular-nums">{stat.value}</dd>
//         </div>
//       ))}
//     </dl>
//   )
// }

// function ZoneDetail({ zone, analytics }: { zone: ZoneRow; analytics?: ZoneAnalytics }) {
//   const queryClient = useQueryClient()
//   const { profile } = useAuth()
//   const [inviteName, setInviteName] = useState('')
//   const [inviteEmail, setInviteEmail] = useState('')
//   const [inviteCode, setInviteCode] = useState<string | null>(null)
//   const [editingId, setEditingId] = useState<string | null>(null)
//   const [editName, setEditName] = useState('')
//   const [editEmail, setEditEmail] = useState('')
//   const [error, setError] = useState<string | null>(null)

//   const staff = useQuery({
//     queryKey: ['zone-staff', zone.id],
//     queryFn: () => fetchZoneStaff(zone.id),
//   })
//   const history = useQuery({
//     queryKey: ['zone-history', zone.id],
//     queryFn: () => fetchZoneHistory(zone.id),
//   })

//   const refresh = () => {
//     void queryClient.invalidateQueries({ queryKey: ['zone-staff', zone.id] })
//     void queryClient.invalidateQueries({ queryKey: ['zone-history', zone.id] })
//     void queryClient.invalidateQueries({ queryKey: ZONES_QUERY_KEY })
//   }

//   const invite = useMutation({
//     mutationFn: () => inviteZoneStaff(zone.id, inviteEmail.trim(), inviteName.trim()),
//     onSuccess: (result) => {
//       setInviteCode(result.code)
//       setError(null)
//       refresh()
//     },
//     onError: (err) => setError(err instanceof Error ? err.message : 'Could not invite staff.'),
//   })

//   const toggle = useMutation({
//     mutationFn: ({ userId, isActive }: { userId: string; isActive: boolean }) =>
//       setZoneStaffActive(userId, isActive),
//     onSuccess: () => refresh(),
//     onError: (err) => setError(err instanceof Error ? err.message : 'Could not update staff.'),
//   })

//   const saveDetails = useMutation({
//     mutationFn: () => {
//       if (!profile?.id) throw new Error('Your administrator session is unavailable.')
//       if (!editingId) throw new Error('Select a staff member first.')
//       if (!editName.trim()) throw new Error('Enter the staff member’s name.')
//       if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(editEmail.trim())) throw new Error('Enter a valid email address.')
//       return updateZoneStaff(profile.id, editingId, editName.trim(), editEmail.trim())
//     },
//     onSuccess: () => {
//       setEditingId(null)
//       setError(null)
//       refresh()
//     },
//     onError: (err) => setError(err instanceof Error ? err.message : 'Could not update staff.'),
//   })

//   return (
//     <div className="grid gap-6 p-5 sm:p-7">
//       <div className="flex flex-wrap items-start justify-between gap-3">
//         <div>
//           <h2 className="text-xl font-bold">{zone.zone_id_code ?? zone.name}</h2>
//           <p className="text-sm text-muted-foreground">{zone.name}</p>
//         </div>
//         <span
//           className={
//             'rounded-full px-3 py-1 text-xs font-semibold ' +
//             (zone.is_activated
//               ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
//               : 'bg-amber-500/15 text-amber-700 dark:text-amber-300')
//           }
//         >
//           {zone.is_activated ? 'Activated' : 'Not activated'}
//         </span>
//       </div>

//       <dl className="grid gap-3 text-sm sm:grid-cols-2">
//         <div>
//           <dt className="text-muted-foreground">Activated at</dt>
//           <dd className="font-medium">{formatDate(zone.activated_at)}</dd>
//         </div>
//         <div>
//           <dt className="text-muted-foreground">Admin email</dt>
//           <dd className="break-all font-medium">{zone.admin_email ?? '—'}</dd>
//         </div>
//       </dl>

//       {analytics ? <AnalyticsStats analytics={analytics} /> : null}

//       {error && (
//         <p role="alert" className="rounded-xl border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
//           {error}
//         </p>
//       )}

//       {!zone.is_activated && (
//         <section className="grid gap-2 border-t border-border pt-5">
//           <h3 className="font-semibold">First-time activation</h3>
//           <p className="text-sm text-muted-foreground">
//             This zone has not been activated yet. The zone representative activates it at <code>/zone/login</code> by
//             entering the Zone ID, an email and a password. The email they choose becomes the zone&apos;s sign-in
//             account and is shown here once activated.
//           </p>
//         </section>
//       )}

//       <section className="grid gap-3 border-t border-border pt-5">
//         <div className="flex items-center justify-between gap-3">
//           <h3 className="font-semibold">Zone staff</h3>
//           <span className="text-xs text-muted-foreground">{staff.data?.length ?? 0} account(s)</span>
//         </div>
//         {staff.isPending ? (
//           <p className="text-sm text-muted-foreground">Loading staff…</p>
//         ) : staff.isError ? (
//           <p className="text-sm text-destructive">Staff could not be loaded.</p>
//         ) : (staff.data?.length ?? 0) === 0 ? (
//           <p className="text-sm text-muted-foreground">No staff accounts yet.</p>
//         ) : (
//           <ul className="grid gap-2">
//             {staff.data?.map((member) => (
//               <li key={member.user_id} className="rounded-xl border border-border bg-white/50 px-4 py-3">
//                 {editingId === member.user_id ? (
//                   <div className="grid gap-2.5 sm:grid-cols-2">
//                     <div>
//                       <label htmlFor={`edit-name-${member.user_id}`} className="mb-1.5 block text-xs font-semibold">
//                         Name
//                       </label>
//                       <Input
//                         id={`edit-name-${member.user_id}`}
//                         value={editName}
//                         onChange={(e) => setEditName(e.target.value)}
//                         className={inputClassName}
//                       />
//                     </div>
//                     <div>
//                       <label htmlFor={`edit-email-${member.user_id}`} className="mb-1.5 block text-xs font-semibold">
//                         Email
//                       </label>
//                       <Input
//                         id={`edit-email-${member.user_id}`}
//                         type="email"
//                         value={editEmail}
//                         onChange={(e) => setEditEmail(e.target.value)}
//                         className={inputClassName}
//                       />
//                     </div>
//                     <div className="flex gap-2 sm:col-span-2">
//                       <button
//                         type="button"
//                         className={primaryButton + ' h-9 px-4'}
//                         disabled={saveDetails.isPending}
//                         onClick={() => saveDetails.mutate()}
//                       >
//                         {saveDetails.isPending ? 'Saving…' : 'Save'}
//                       </button>
//                       <button
//                         type="button"
//                         className={glassButton + ' h-9 px-4'}
//                         disabled={saveDetails.isPending}
//                         onClick={() => setEditingId(null)}
//                       >
//                         Cancel
//                       </button>
//                     </div>
//                   </div>
//                 ) : (
//                   <div className="flex flex-wrap items-center justify-between gap-3">
//                     <div className="min-w-0">
//                       <p className="truncate text-sm font-semibold">{member.display_name || member.email}</p>
//                       <p className="truncate text-xs text-muted-foreground">{member.email}</p>
//                     </div>
//                     <div className="flex gap-2">
//                       <button
//                         type="button"
//                         className={glassButton + ' h-9 px-3'}
//                         onClick={() => {
//                           setEditingId(member.user_id)
//                           setEditName(member.display_name || '')
//                           setEditEmail(member.email)
//                           setError(null)
//                         }}
//                       >
//                         Edit
//                       </button>
//                       <button
//                         type="button"
//                         className={glassButton + ' h-9 px-3'}
//                         disabled={toggle.isPending}
//                         onClick={() => toggle.mutate({ userId: member.user_id, isActive: !member.is_active })}
//                       >
//                         {member.is_active ? 'Deactivate' : 'Reactivate'}
//                       </button>
//                     </div>
//                   </div>
//                 )}
//               </li>
//             ))}
//           </ul>
//         )}

//         {zone.is_activated && (
//           <div className="grid gap-3 border-t border-border pt-4">
//             <h4 className="text-sm font-semibold">Invite an additional staff member</h4>
//             <p className="text-sm text-muted-foreground">
//               Each person gets their own account and a single-use invitation. They cannot activate the zone with the Zone ID alone.
//             </p>
//             <div className="grid gap-3 sm:grid-cols-2">
//               <div>
//                 <label htmlFor="invite-name" className="mb-1.5 block text-sm font-semibold">
//                   Name
//                 </label>
//                 <Input id="invite-name" value={inviteName} onChange={(e) => setInviteName(e.target.value)} className={inputClassName} placeholder="e.g. Mary" />
//               </div>
//               <div>
//                 <label htmlFor="invite-email" className="mb-1.5 block text-sm font-semibold">
//                   Email
//                 </label>
//                 <Input id="invite-email" type="email" value={inviteEmail} onChange={(e) => setInviteEmail(e.target.value)} className={inputClassName} placeholder="mary@example.com" />
//               </div>
//             </div>
//             <div>
//               <button type="button" className={primaryButton} disabled={invite.isPending || !inviteEmail.trim()} onClick={() => invite.mutate()}>
//                 {invite.isPending && <Loader2 size={15} className="animate-spin" aria-hidden />}
//                 {invite.isPending ? 'Inviting…' : 'Create invitation'}
//               </button>
//               {inviteCode && <CodeBox code={inviteCode} />}
//             </div>
//           </div>
//         )}
//       </section>

//       <section className="grid gap-3 border-t border-border pt-5">
//         <h3 className="font-semibold">Activation history</h3>
//         {history.isPending ? (
//           <p className="text-sm text-muted-foreground">Loading history…</p>
//         ) : history.isError ? (
//           <p className="text-sm text-destructive">History could not be loaded.</p>
//         ) : (history.data?.length ?? 0) === 0 ? (
//           <p className="text-sm text-muted-foreground">No codes have been issued for this zone.</p>
//         ) : (
//           <div className="overflow-auto">
//             <table className="w-full text-left text-sm">
//               <caption className="sr-only">Authorization and invitation codes for this zone</caption>
//               <thead className="text-muted-foreground">
//                 <tr>
//                   <th scope="col" className="px-2 py-2 font-medium">Type</th>
//                   <th scope="col" className="px-2 py-2 font-medium">Email</th>
//                   <th scope="col" className="px-2 py-2 font-medium">Issued</th>
//                   <th scope="col" className="px-2 py-2 font-medium">Expires</th>
//                   <th scope="col" className="px-2 py-2 font-medium">Used</th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {history.data?.map((entry) => (
//                   <tr key={entry.code_id} className="border-t border-border">
//                     <td className="px-2 py-2">{entry.kind === 'staff_invitation' ? 'Staff invite' : 'Zone activation'}</td>
//                     <td className="px-2 py-2 break-all">{entry.email}</td>
//                     <td className="px-2 py-2">{formatDate(entry.created_at)}</td>
//                     <td className="px-2 py-2">{formatDate(entry.expires_at)}</td>
//                     <td className="px-2 py-2">{entry.used_at ? formatDate(entry.used_at) : 'Unused'}</td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         )}
//       </section>
//     </div>
//   )
// }

// export default function ZonesPage() {
//   const zones = useQuery({ queryKey: ZONES_QUERY_KEY, queryFn: fetchZones })
//   const analytics = useQuery({ queryKey: ['zone-analytics'], queryFn: fetchZoneAnalytics })
//   const [tab, setTab] = useState<'analytics' | 'activation'>('analytics')
//   const [search, setSearch] = useState('')
//   const [selectedId, setSelectedId] = useState<string | null>(null)
//   const dialogRef = useRef<HTMLDialogElement>(null)

//   const term = search.trim().toLowerCase()

//   const filteredAnalytics = useMemo(() => {
//     const rows = analytics.data ?? []
//     if (!term) return rows
//     return rows.filter((zone) => `${zone.zone_name} ${zone.zone_id_code ?? ''}`.toLowerCase().includes(term))
//   }, [analytics.data, term])

//   const filteredZones = useMemo(() => {
//     const rows = zones.data ?? []
//     if (!term) return rows
//     return rows.filter(
//       (zone) => (zone.zone_id_code ?? '').toLowerCase().includes(term) || zone.name.toLowerCase().includes(term),
//     )
//   }, [zones.data, term])

//   const selected = (zones.data ?? []).find((zone) => zone.id === selectedId) ?? null
//   const selectedAnalytics = (analytics.data ?? []).find((zone) => zone.zone_id === selectedId)

//   useEffect(() => {
//     const dialog = dialogRef.current
//     if (!dialog) return

//     if (selected && !dialog.open) dialog.showModal()
//     if (!selected && dialog.open) dialog.close()
//   }, [selected])

//   const tabs = [
//     { id: 'analytics' as const, label: 'Zone Analytics' },
//     { id: 'activation' as const, label: 'Activation & Staff' },
//   ]

//   return (
//     <PageContainer className="grid gap-6 py-10">
//       <header>
//         <h1 className="text-3xl font-bold">Zones</h1>
//         <p className="mt-1 text-sm text-muted-foreground">
//           Review zone performance and manage activation, authorization codes and staff accounts.
//         </p>
//       </header>

//       <div role="tablist" aria-label="Zones sections" className="flex gap-1 border-b border-border">
//         {tabs.map((item) => (
//           <button
//             key={item.id}
//             type="button"
//             role="tab"
//             aria-selected={tab === item.id}
//             onClick={() => setTab(item.id)}
//             className={
//               'px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ' +
//               (tab === item.id
//                 ? 'border-b-2 border-primary text-foreground'
//                 : 'border-b-2 border-transparent text-muted-foreground hover:text-foreground')
//             }
//           >
//             {item.label}
//           </button>
//         ))}
//       </div>

//       <GlassCard className="p-0">
//         <div className="flex flex-wrap items-center justify-between gap-3 p-5">
//           <div className="w-full sm:w-72">
//             <label htmlFor="zone-search" className="mb-1.5 block text-sm font-semibold">
//               Search
//             </label>
//             <Input
//               id="zone-search"
//               value={search}
//               onChange={(e) => setSearch(e.target.value)}
//               className={inputClassName}
//               placeholder="Zone ID or name"
//             />
//           </div>
//           <p className="text-sm text-muted-foreground">
//             {tab === 'analytics'
//               ? `${analytics.data?.length ?? 0} zones · ${filteredAnalytics.length} shown`
//               : `${zones.data?.length ?? 0} zones · ${filteredZones.length} shown`}
//           </p>
//         </div>

//         {tab === 'analytics' ? (
//           analytics.isPending ? (
//             <p className="p-5 text-sm text-muted-foreground">Loading zone analytics…</p>
//           ) : analytics.isError ? (
//             <p className="p-5 text-sm text-destructive">Zone analytics could not be loaded.</p>
//           ) : (
//             <div className="max-h-[32rem] overflow-auto">
//               <table className="w-full min-w-[52rem] text-left text-sm">
//                 <caption className="sr-only">Registration analytics for every zone</caption>
//                 <thead className="sticky top-0 bg-white/90 text-muted-foreground backdrop-blur">
//                   <tr>
//                     <th scope="col" className="px-4 py-2 font-medium">Zone ID</th>
//                     <th scope="col" className="px-4 py-2 font-medium">Name</th>
//                     <th scope="col" className="px-4 py-2 text-right font-medium">Registered</th>
//                     <th scope="col" className="px-4 py-2 text-right font-medium">Paid</th>
//                     <th scope="col" className="px-4 py-2 text-right font-medium">Unpaid</th>
//                     <th scope="col" className="px-4 py-2 text-right font-medium">Managers</th>
//                     <th scope="col" className="px-4 py-2 text-right font-medium">Cell leaders</th>
//                     <th scope="col" className="px-4 py-2 font-medium">
//                       <span className="sr-only">Actions</span>
//                     </th>
//                   </tr>
//                 </thead>
//                 <tbody>
//                   {filteredAnalytics.map((zone) => (
//                     <tr
//                       key={zone.zone_id}
//                       className={'cursor-pointer border-t border-border hover:bg-muted/40 ' + (zone.zone_id === selectedId ? 'bg-primary/5' : '')}
//                       onClick={() => setSelectedId(zone.zone_id)}
//                     >
//                       <td className="px-4 py-2 font-semibold">{zone.zone_id_code ?? '—'}</td>
//                       <td className="px-4 py-2">{zone.zone_name}</td>
//                       <td className="px-4 py-2 text-right tabular-nums">{zone.total_registered}</td>
//                       <td className="px-4 py-2 text-right tabular-nums">{zone.paid}</td>
//                       <td className="px-4 py-2 text-right tabular-nums">{zone.unpaid}</td>
//                       <td className="px-4 py-2 text-right tabular-nums">{zone.zone_managers}</td>
//                       <td className="px-4 py-2 text-right tabular-nums">{zone.cell_leaders}</td>
//                       <td className="px-4 py-2 text-right">
//                         <button
//                           type="button"
//                           className={glassButton + ' h-9 px-3'}
//                           aria-expanded={zone.zone_id === selectedId}
//                           aria-haspopup="dialog"
//                           aria-controls="zone-management-dialog"
//                           onClick={(event) => {
//                             event.stopPropagation()
//                             setSelectedId((current) => (current === zone.zone_id ? null : zone.zone_id))
//                           }}
//                         >
//                           View
//                         </button>
//                       </td>
//                     </tr>
//                   ))}
//                   {filteredAnalytics.length === 0 && (
//                     <tr>
//                       <td colSpan={8} className="px-4 py-6 text-center text-muted-foreground">
//                         No zones match “{search}”.
//                       </td>
//                     </tr>
//                   )}
//                 </tbody>
//               </table>
//             </div>
//           )
//         ) : zones.isPending ? (
//           <p className="p-5 text-sm text-muted-foreground">Loading zones…</p>
//         ) : zones.isError ? (
//           <p className="p-5 text-sm text-destructive">Zones could not be loaded.</p>
//         ) : (
//           <div className="max-h-[32rem] overflow-auto">
//             <table className="w-full text-left text-sm">
//               <caption className="sr-only">All zones and their activation status</caption>
//               <thead className="sticky top-0 bg-white/90 text-muted-foreground backdrop-blur">
//                 <tr>
//                   <th scope="col" className="px-4 py-2 font-medium">Zone ID</th>
//                   <th scope="col" className="px-4 py-2 font-medium">Name</th>
//                   <th scope="col" className="px-4 py-2 font-medium">Status</th>
//                   <th scope="col" className="px-4 py-2 font-medium">Activated</th>
//                   <th scope="col" className="px-4 py-2 font-medium">
//                     <span className="sr-only">Actions</span>
//                   </th>
//                 </tr>
//               </thead>
//               <tbody>
//                 {filteredZones.map((zone) => (
//                   <tr
//                     key={zone.id}
//                     className={'border-t border-border ' + (zone.id === selectedId ? 'bg-primary/5' : '')}
//                   >
//                     <td className="px-4 py-2 font-semibold">{zone.zone_id_code ?? '—'}</td>
//                     <td className="px-4 py-2">{zone.name}</td>
//                     <td className="px-4 py-2">
//                       <span className={zone.is_activated ? 'text-emerald-700 dark:text-emerald-300' : 'text-amber-700 dark:text-amber-300'}>
//                         {zone.is_activated ? 'Activated' : 'Not activated'}
//                       </span>
//                     </td>
//                     <td className="px-4 py-2">{formatDate(zone.activated_at)}</td>
//                     <td className="px-4 py-2 text-right">
//                       <button
//                         type="button"
//                         className={glassButton + ' h-9 px-3'}
//                         aria-expanded={zone.id === selectedId}
//                         aria-haspopup="dialog"
//                         aria-controls="zone-management-dialog"
//                         onClick={() => setSelectedId((current) => (current === zone.id ? null : zone.id))}
//                       >
//                         Manage
//                       </button>
//                     </td>
//                   </tr>
//                 ))}
//                 {filteredZones.length === 0 && (
//                   <tr>
//                     <td colSpan={5} className="px-4 py-6 text-center text-muted-foreground">
//                       No zones match “{search}”.
//                     </td>
//                   </tr>
//                 )}
//               </tbody>
//             </table>
//           </div>
//         )}
//       </GlassCard>

//       <dialog
//         ref={dialogRef}
//         id="zone-management-dialog"
//         aria-labelledby="zone-management-title"
//         onClose={() => setSelectedId(null)}
//         onClick={(event) => {
//           if (event.target === event.currentTarget) dialogRef.current?.close()
//         }}
//         className="m-auto max-h-[min(92dvh,56rem)] w-[min(96vw,64rem)] overflow-hidden rounded-[1.75rem] border border-border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-slate-950/60 backdrop:backdrop-blur-sm"
//       >
//         {selected && (
//           <div className="flex max-h-[min(92dvh,56rem)] flex-col overflow-hidden">
//             <header className="relative flex shrink-0 items-start justify-between gap-4 border-b border-border bg-card/95 px-5 py-5 backdrop-blur sm:px-7">
//               <div aria-hidden className="absolute inset-x-0 top-0 flex h-1">
//                 <span className="flex-1 bg-[#2a45e6]" />
//                 <span className="flex-1 bg-[#d6168f]" />
//                 <span className="flex-1 bg-[#ffd27a]" />
//               </div>
//               <div className="pt-1">
//                 <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Zone management</p>
//                 <h2 id="zone-management-title" className="mt-1 text-xl font-bold tracking-tight sm:text-2xl">
//                   {selected.zone_id_code ? `${selected.zone_id_code} ZONE` : selected.name}
//                 </h2>
//                 <p className="mt-1 text-sm text-muted-foreground">Performance, activation, staff access and invitation history.</p>
//               </div>
//               <button
//                 type="button"
//                 onClick={() => dialogRef.current?.close()}
//                 aria-label="Close zone management"
//                 className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
//               >
//                 <X aria-hidden className="size-5" />
//               </button>
//             </header>
//             <div className="min-h-0 overflow-y-auto overscroll-contain">
//               <ZoneDetail key={selected.id} zone={selected} analytics={selectedAnalytics} />
//             </div>
//           </div>
//         )}
//       </dialog>
//     </PageContainer>
//   )
// }


import { useMemo, useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CheckCircle2, ChevronDown, Download, Hourglass, MapPinned, PauseCircle, Search, Users } from 'lucide-react'

import { PageContainer } from '@/components/shared/PageContainer'
import { StatCard, StatCardSkeleton } from '@/components/shared/StatCard'
import { fetchZoneAllocations } from '@/features/allocations/api'
import {
  ZONES_QUERY_KEY,
  fetchZoneAnalytics,
  fetchZonePerformanceSeries,
  fetchZones,
} from '@/features/zones/api'
import { DateRangeMenu } from '@/features/zones/DateRangeMenu'
import { lastDays, type DateRange } from '@/features/zones/dateRange'
import { TopZones } from '@/features/zones/TopZones'
import { ZoneDetailDialog } from '@/features/zones/ZoneDetailDialog'
import { ZonePerformanceChart } from '@/features/zones/ZonePerformanceChart'
import { ActivationTable, Pagination, ZonesTable, type SortKey, type SortState } from '@/features/zones/ZoneTable'
import { ghostButton, inputClassName, selectClassName } from '@/features/zones/zoneStyles'
import {
  buildZoneOverview,
  downloadZonesCsv,
  matchesPaymentFilter,
  percent,
  type PaymentFilter,
  type ZoneStatus,
} from '@/features/zones/zoneUtils'
import { cn } from '@/lib/utils'

type Tab = 'analytics' | 'activation'

const tabs: { id: Tab; label: string }[] = [
  { id: 'analytics', label: 'Zone Analytics' },
  { id: 'activation', label: 'Activation & Staff' },
]

function FilterSelect({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: React.ReactNode }) {
  return (
    <div className="relative">
      <select aria-label={label} value={value} onChange={(e) => onChange(e.target.value)} className={cn(selectClassName, 'w-full sm:w-auto')}>
        {children}
      </select>
      <ChevronDown size={15} aria-hidden className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted-foreground" />
    </div>
  )
}

export default function ZonesPage() {
  const zones = useQuery({ queryKey: ZONES_QUERY_KEY, queryFn: fetchZones })
  const analytics = useQuery({ queryKey: ['zone-analytics'], queryFn: fetchZoneAnalytics })
  const allocations = useQuery({ queryKey: ['zone-allocations'], queryFn: fetchZoneAllocations })

  const [range, setRange] = useState<DateRange>(() => lastDays(30))
  const series = useQuery({
    queryKey: ['zone-performance-series', range.from.toDateString(), range.to.toDateString()],
    queryFn: () => fetchZonePerformanceSeries(range.from, range.to),
  })

  const [tab, setTab] = useState<Tab>('analytics')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | ZoneStatus>('all')
  const [paymentFilter, setPaymentFilter] = useState<PaymentFilter>('all')
  const [sort, setSort] = useState<SortState>({ key: 'zoneIdCode', dir: 'asc' })
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(10)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const tableRef = useRef<HTMLElement>(null)

  const overview = useMemo(() => buildZoneOverview(zones.data ?? [], analytics.data ?? []), [zones.data, analytics.data])

  const counts = useMemo(() => {
    const by = (status: ZoneStatus) => overview.filter((row) => row.status === status).length
    return { total: overview.length, active: by('active'), pending: by('pending'), inactive: by('inactive') }
  }, [overview])

  const confirmedByZone = useMemo(
    () => new Map((allocations.data ?? []).map((row) => [row.zone_id, row.confirmed_amount])),
    [allocations.data],
  )

  const term = search.trim().toLowerCase()
  const filtered = useMemo(() => {
    const rows = overview.filter((row) => {
      if (term && !`${row.zoneIdCode} ${row.name}`.toLowerCase().includes(term)) return false
      if (statusFilter !== 'all' && row.status !== statusFilter) return false
      if (tab === 'analytics' && !matchesPaymentFilter(row, paymentFilter)) return false
      return true
    })
    const factor = sort.dir === 'asc' ? 1 : -1
    return rows.sort((a, b) =>
      sort.key === 'zoneIdCode'
        ? a.zoneIdCode.localeCompare(b.zoneIdCode, undefined, { numeric: true }) * factor
        : (a[sort.key] - b[sort.key]) * factor || a.zoneIdCode.localeCompare(b.zoneIdCode, undefined, { numeric: true }),
    )
  }, [overview, term, statusFilter, paymentFilter, sort, tab])

  const lastPage = Math.max(Math.ceil(filtered.length / pageSize), 1)
  const currentPage = Math.min(page, lastPage)
  const pageRows = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize)

  const selected = (zones.data ?? []).find((zone) => zone.id === selectedId) ?? null
  const selectedAnalytics = (analytics.data ?? []).find((zone) => zone.zone_id === selectedId)

  const loading = zones.isPending || analytics.isPending
  const failed = zones.isError || analytics.isError

  function handleSort(key: SortKey) {
    setSort((current) => (current.key === key ? { key, dir: current.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: key === 'zoneIdCode' ? 'asc' : 'desc' }))
    setPage(1)
  }

  function viewAllTop() {
    setTab('analytics')
    setSort({ key: 'registrations', dir: 'desc' })
    setPage(1)
    tableRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  const resetPaging = () => setPage(1)

  return (
    <PageContainer className="grid max-w-7xl gap-6 py-6 sm:py-10">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <span className="grid size-16 shrink-0 place-items-center rounded-3xl bg-primary/10 text-primary">
            <MapPinned size={30} strokeWidth={1.8} aria-hidden />
          </span>
          <div>
            <h1 className="text-3xl font-bold">Zones</h1>
            <p className="mt-1 text-sm text-muted-foreground">Review zone performance and manage activation, authorization codes and staff accounts.</p>
          </div>
        </div>
        <DateRangeMenu value={range} onChange={setRange} />
      </header>

      <div role="tablist" aria-label="Zones sections" className="flex gap-1 border-b border-border">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={tab === item.id}
            onClick={() => {
              setTab(item.id)
              resetPaging()
            }}
            className={cn(
              '-mb-px border-b-2 px-4 py-2.5 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
              tab === item.id ? 'border-primary text-primary' : 'border-transparent text-muted-foreground hover:text-foreground',
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <section aria-label="Zone totals" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {loading ? (
          [0, 1, 2, 3].map((i) => <StatCardSkeleton key={i} />)
        ) : (
          <>
            <StatCard label="Total zones" value={counts.total} icon={Users} tone="blue" />
            <StatCard label="Active zones" value={counts.active} note={`${percent(counts.active, counts.total)}%`} icon={CheckCircle2} tone="green" />
            <StatCard label="Pending activation" value={counts.pending} note={`${percent(counts.pending, counts.total)}%`} icon={Hourglass} tone="violet" />
            <StatCard label="Inactive zones" value={counts.inactive} note={`${percent(counts.inactive, counts.total)}%`} icon={PauseCircle} tone="amber" />
          </>
        )}
      </section>

      <section ref={tableRef} aria-label="Zones" className="scroll-mt-4 overflow-hidden rounded-3xl border border-border bg-card shadow-[0_8px_32px_rgb(20_23_43/0.05)]">
        <div className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
          <div className="relative min-w-0 flex-1 basis-60">
            <label htmlFor="zone-search" className="sr-only">Search zones</label>
            <Search size={16} aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted-foreground" />
            <input
              id="zone-search"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                resetPaging()
              }}
              className={cn(inputClassName, 'pl-10')}
              placeholder="Search by Zone ID or Zone Name…"
            />
          </div>
          <FilterSelect
            label="Filter by status"
            value={statusFilter}
            onChange={(value) => {
              setStatusFilter(value as 'all' | ZoneStatus)
              resetPaging()
            }}
          >
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="pending">Pending</option>
            <option value="inactive">Inactive</option>
          </FilterSelect>
          {tab === 'analytics' && (
            <FilterSelect
              label="Filter by payment status"
              value={paymentFilter}
              onChange={(value) => {
                setPaymentFilter(value as PaymentFilter)
                resetPaging()
              }}
            >
              <option value="all">All payment status</option>
              <option value="cleared">Fully paid</option>
              <option value="owing">Has unpaid</option>
              <option value="none">No registrations</option>
            </FilterSelect>
          )}
          <button type="button" className={cn(ghostButton, 'shadow-sm')} disabled={filtered.length === 0} onClick={() => downloadZonesCsv(filtered)}>
            <Download size={16} aria-hidden className="text-primary" />
            Export zones
          </button>
        </div>

        {loading ? (
          <p className="p-6 text-sm text-muted-foreground">Loading zones…</p>
        ) : failed ? (
          <p role="alert" className="p-6 text-sm text-destructive">Zones could not be loaded. Refresh and try again.</p>
        ) : tab === 'analytics' ? (
          <ZonesTable
            rows={pageRows}
            startIndex={(currentPage - 1) * pageSize + 1}
            sort={sort}
            onSort={handleSort}
            selectedId={selectedId}
            onView={setSelectedId}
            emptyText="No zones match your filters."
          />
        ) : (
          <ActivationTable rows={pageRows} selectedId={selectedId} onManage={setSelectedId} emptyText="No zones match your filters." />
        )}

        {!loading && !failed && (
          <Pagination page={currentPage} pageSize={pageSize} total={filtered.length} onPage={setPage} onPageSize={(size) => { setPageSize(size); setPage(1) }} />
        )}
      </section>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <ZonePerformanceChart points={series.data} loading={series.isPending} error={series.isError} />
        <TopZones rows={overview} confirmedByZone={confirmedByZone} loading={loading} onViewAll={viewAllTop} />
      </div>

      <ZoneDetailDialog zone={selected} analytics={selectedAnalytics} onClose={() => setSelectedId(null)} />
    </PageContainer>
  )
}
