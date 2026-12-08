// import { useMutation, useQueryClient } from '@tanstack/react-query'
// import { ChevronDown, Info, Send, Trophy, Wallet } from 'lucide-react'
// import { useState } from 'react'

// import { allocateZoneSpaces, type ZoneAllocation } from '@/features/allocations/api'
// import { NAVY } from '@/features/auth/authStyles'
// import { useAuth } from '@/lib/auth-context'
// import { cn } from '@/lib/utils'
// import { PaymentDialog } from '../PaymentDialog'
// import { formatEspees } from '../voucher'
// import { CardHeading, cardClass } from './CardHeading'
// import { refreshPaymentData } from './hqPaymentsData'

// const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
// const field = 'h-11 w-full rounded-xl border border-border bg-white px-3.5 text-sm outline-none transition-colors focus:border-primary focus:ring-4 focus:ring-primary/10'

// interface Props {
//   zones: Map<string, string> | undefined
//   allocations: ZoneAllocation[] | undefined
//   onIssued: (message: string) => void
// }

// /** HQ issues Espees straight to a zone. Nothing is saved until HQ confirms the summary. */
// export function IssueEspeesCard({ zones, allocations, onIssued }: Props) {
//   const { profile } = useAuth()
//   const queryClient = useQueryClient()
//   const [zoneId, setZoneId] = useState('')
//   const [amount, setAmount] = useState('')
//   const [reference, setReference] = useState('')
//   const [confirming, setConfirming] = useState(false)
//   const [error, setError] = useState<string | null>(null)

//   const spaces = Number(amount)
//   const valid = zoneId !== '' && Number.isInteger(spaces) && spaces > 0
//   const balance = allocations?.find((row) => row.zone_id === zoneId)
//   const zoneName = zones?.get(zoneId) ?? 'the zone'
//   const remainingShare = balance && balance.approved_spaces > 0 ? Math.round((balance.remaining_spaces / balance.approved_spaces) * 100) : 0

//   const issue = useMutation({
//     mutationFn: () => {
//       if (!profile?.id) throw new Error('Your administrator session is unavailable.')
//       return allocateZoneSpaces(profile.id, zoneId, spaces, reference)
//     },
//     onSuccess: async () => {
//       setConfirming(false)
//       setAmount('')
//       setReference('')
//       setError(null)
//       onIssued(`Issued ${formatEspees(spaces)} to ${zoneName}.`)
//       await refreshPaymentData(queryClient)
//     },
//     onError: (e) => {
//       setConfirming(false)
//       setError(e instanceof Error ? e.message : 'The Espees could not be issued.')
//     },
//   })

//   return (
//     <section aria-labelledby="issue-heading" className={cn(cardClass, 'grid content-start gap-4 p-4 sm:p-5')}>
//       <CardHeading id="issue-heading" icon={Trophy} title="Issue Espees to Zone" subtitle="Select a zone and allocate Espees for their use." />

//       <form
//         className="grid gap-3.5"
//         onSubmit={(event) => {
//           event.preventDefault()
//           setError(null)
//           if (valid) setConfirming(true)
//         }}
//       >
//         <div className="grid gap-1.5">
//           <label htmlFor="issue-zone" className="text-sm font-medium">Zone</label>
//           <div className="relative">
//             <select id="issue-zone" value={zoneId} onChange={(event) => setZoneId(event.target.value)} className={cn(field, 'appearance-none pr-10')}>
//               <option value="">Select a zone…</option>
//               {zones ? [...zones].map(([id, name]) => <option key={id} value={id}>{name}</option>) : null}
//             </select>
//             <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
//           </div>
//         </div>

//         <div className="grid gap-1.5">
//           <label htmlFor="issue-amount" className="text-sm font-medium">Amount (Espees)</label>
//           <input id="issue-amount" type="number" inputMode="numeric" min="1" step="1" placeholder="e.g. 1,000" value={amount} onChange={(event) => setAmount(event.target.value)} className={field} />
//         </div>

//         <div className="grid gap-1.5">
//           <label htmlFor="issue-reference" className="text-sm font-medium">Reference (Optional)</label>
//           <input id="issue-reference" maxLength={120} placeholder="e.g. Q4 allocation" value={reference} onChange={(event) => setReference(event.target.value)} className={field} />
//         </div>

//         <p className="flex items-start gap-2.5 rounded-xl border border-primary/15 bg-primary/5 px-3.5 py-3 text-xs leading-relaxed text-foreground">
//           <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
//           The zone will be able to use these Espees for delegate registrations until the balance is exhausted.
//         </p>

//         {error ? <p role="alert" className="text-sm font-medium text-destructive">{error}</p> : null}

//         <button type="submit" disabled={!valid || issue.isPending} className={cn('inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50', focusRing)}>
//           <Send aria-hidden className="size-4" />
//           Issue Espees
//         </button>
//       </form>

//       <div className="rounded-xl border border-border p-3.5">
//         <div className="flex items-center gap-3">
//           <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-muted/60 text-muted-foreground"><Wallet className="size-[18px]" strokeWidth={1.8} /></span>
//           <div className="min-w-0">
//             <p className="text-xs text-muted-foreground">Zone Current Balance</p>
//             <p className="font-display text-lg font-bold tabular-nums" style={{ color: NAVY }}>
//               {zoneId === '' ? '—' : balance ? formatEspees(balance.remaining_spaces) : allocations ? '0 Espees' : 'Loading…'}
//             </p>
//           </div>
//         </div>
//         <div className="mt-3 flex items-center gap-3">
//           <div role="progressbar" aria-label="Share of issued Espees still available" aria-valuemin={0} aria-valuemax={100} aria-valuenow={remainingShare} className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
//             <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-500" style={{ width: `${remainingShare}%` }} />
//           </div>
//           <span className="shrink-0 text-xs text-muted-foreground">
//             {zoneId === '' ? 'Pick a zone' : balance && balance.approved_spaces > 0 ? `${remainingShare}% remaining` : 'None issued yet'}
//           </span>
//         </div>
//       </div>

//       {confirming ? (
//         <PaymentDialog open onOpenChange={(open) => { if (!open && !issue.isPending) setConfirming(false) }} title="Issue Espees?" description="Check the details. This adds to the zone's allocation straight away.">
//           <dl className="grid gap-2.5 text-sm">
//             <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Zone</dt><dd className="font-semibold">{zoneName}</dd></div>
//             <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Issuing</dt><dd className="font-semibold tabular-nums">{formatEspees(spaces)}</dd></div>
//             <div className="flex justify-between gap-4"><dt className="text-muted-foreground">New balance</dt><dd className="font-semibold tabular-nums">{formatEspees((balance?.remaining_spaces ?? 0) + spaces)}</dd></div>
//             {reference.trim() ? <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Reference</dt><dd className="font-semibold break-all">{reference.trim()}</dd></div> : null}
//           </dl>
//           <div className="mt-5 flex flex-wrap justify-end gap-2.5">
//             <button type="button" disabled={issue.isPending} onClick={() => setConfirming(false)} className="h-10 rounded-full border border-border bg-white px-5 text-sm font-semibold hover:bg-muted/40 disabled:opacity-50">Cancel</button>
//             <button type="button" disabled={issue.isPending} onClick={() => issue.mutate()} className="h-10 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
//               {issue.isPending ? 'Issuing…' : 'Confirm and issue'}
//             </button>
//           </div>
//         </PaymentDialog>
//       ) : null}
//     </section>
//   )
// }

// import { useMutation, useQueryClient } from '@tanstack/react-query'
// import { ChevronDown, Info, Send, Trophy, Wallet } from 'lucide-react'
// import { useState } from 'react'

// import espeesLogo from '@/assets/espees.png'
// import { allocateZoneSpaces, type ZoneAllocation } from '@/features/allocations/api'
// import { NAVY } from '@/features/auth/authStyles'
// import { useAuth } from '@/lib/auth-context'
// import { cn } from '@/lib/utils'
// import { PaymentDialog } from '../PaymentDialog'
// import { formatEspees } from '../voucher'
// import { CardHeading, cardClass } from './CardHeading'
// import { EspeesAmount } from './EspeesAmount'
// import { refreshPaymentData } from './hqPaymentsData'

// const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
// const field = 'h-11 w-full rounded-xl border border-border bg-white px-3.5 text-sm outline-none transition-colors focus:border-primary focus:ring-4 focus:ring-primary/10'

// interface Props {
//   zones: Map<string, string> | undefined
//   allocations: ZoneAllocation[] | undefined
//   onIssued: (message: string) => void
// }

// /** HQ issues Espees straight to a zone. Nothing is saved until HQ confirms the summary. */
// export function IssueEspeesCard({ zones, allocations, onIssued }: Props) {
//   const { profile } = useAuth()
//   const queryClient = useQueryClient()
//   const [zoneId, setZoneId] = useState('')
//   const [amount, setAmount] = useState('')
//   const [reference, setReference] = useState('')
//   const [confirming, setConfirming] = useState(false)
//   const [error, setError] = useState<string | null>(null)

//   const spaces = Number(amount)
//   const valid = zoneId !== '' && Number.isInteger(spaces) && spaces > 0
//   const balance = allocations?.find((row) => row.zone_id === zoneId)
//   const zoneName = zones?.get(zoneId) ?? 'the zone'
//   const remainingShare = balance && balance.approved_spaces > 0 ? Math.round((balance.remaining_spaces / balance.approved_spaces) * 100) : 0

//   const issue = useMutation({
//     mutationFn: () => {
//       if (!profile?.id) throw new Error('Your administrator session is unavailable.')
//       return allocateZoneSpaces(profile.id, zoneId, spaces, reference)
//     },
//     onSuccess: async () => {
//       setConfirming(false)
//       setAmount('')
//       setReference('')
//       setError(null)
//       onIssued(`Issued ${formatEspees(spaces)} to ${zoneName}.`)
//       await refreshPaymentData(queryClient)
//     },
//     onError: (e) => {
//       setConfirming(false)
//       setError(e instanceof Error ? e.message : 'The Espees could not be issued.')
//     },
//   })

//   return (
//     <section aria-labelledby="issue-heading" className={cn(cardClass, 'grid content-start gap-4 p-4 sm:p-5')}>
//       <CardHeading id="issue-heading" icon={Trophy} title="Issue Espees to Zone" subtitle="Select a zone and allocate Espees for their use." />

//       <form
//         className="grid gap-3.5"
//         onSubmit={(event) => {
//           event.preventDefault()
//           setError(null)
//           if (valid) setConfirming(true)
//         }}
//       >
//         <div className="grid gap-1.5">
//           <label htmlFor="issue-zone" className="text-sm font-medium">Zone</label>
//           <div className="relative">
//             <select id="issue-zone" value={zoneId} onChange={(event) => setZoneId(event.target.value)} className={cn(field, 'appearance-none pr-10')}>
//               <option value="">Select a zone…</option>
//               {zones ? [...zones].map(([id, name]) => <option key={id} value={id}>{name}</option>) : null}
//             </select>
//             <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
//           </div>
//         </div>

//         <div className="grid gap-1.5">
//           <label htmlFor="issue-amount" className="text-sm font-medium">Amount (Espees)</label>
//           <div className="relative">
//             <img src={espeesLogo} alt="" aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 object-contain" />
//             <input id="issue-amount" type="number" inputMode="numeric" min="1" step="1" placeholder="e.g. 1,000" value={amount} onChange={(event) => setAmount(event.target.value)} className={cn(field, 'pl-10')} />
//           </div>
//         </div>

//         <div className="grid gap-1.5">
//           <label htmlFor="issue-reference" className="text-sm font-medium">Reference (Optional)</label>
//           <input id="issue-reference" maxLength={120} placeholder="e.g. Q4 allocation" value={reference} onChange={(event) => setReference(event.target.value)} className={field} />
//         </div>

//         <p className="flex items-start gap-2.5 rounded-xl border border-primary/15 bg-primary/5 px-3.5 py-3 text-xs leading-relaxed text-foreground">
//           <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
//           The zone will be able to use these Espees for delegate registrations until the balance is exhausted.
//         </p>

//         {error ? <p role="alert" className="text-sm font-medium text-destructive">{error}</p> : null}

//         <button type="submit" disabled={!valid || issue.isPending} className={cn('inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50', focusRing)}>
//           <Send aria-hidden className="size-4" />
//           Issue Espees
//         </button>
//       </form>

//       <div className="rounded-xl border border-border p-3.5">
//         <div className="flex items-center gap-3">
//           <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-500/15 text-blue-600"><Wallet className="size-[18px]" strokeWidth={1.8} /></span>
//           <div className="min-w-0">
//             <p className="text-xs text-muted-foreground">Zone Current Balance</p>
//             <p className="font-display text-lg font-bold tabular-nums" style={{ color: NAVY }}>
//               {zoneId === '' ? '—' : balance ? <EspeesAmount value={balance.remaining_spaces} /> : allocations ? <EspeesAmount value={0} /> : 'Loading…'}
//             </p>
//           </div>
//         </div>
//         <div className="mt-3 flex items-center gap-3">
//           <div role="progressbar" aria-label="Share of issued Espees still available" aria-valuemin={0} aria-valuemax={100} aria-valuenow={remainingShare} className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
//             <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-500" style={{ width: `${remainingShare}%` }} />
//           </div>
//           <span className="shrink-0 text-xs text-muted-foreground">
//             {zoneId === '' ? 'Pick a zone' : balance && balance.approved_spaces > 0 ? `${remainingShare}% remaining` : 'None issued yet'}
//           </span>
//         </div>
//       </div>

//       {confirming ? (
//         <PaymentDialog open onOpenChange={(open) => { if (!open && !issue.isPending) setConfirming(false) }} title="Issue Espees?" description="Check the details. This adds to the zone's allocation straight away.">
//           <dl className="grid gap-2.5 text-sm">
//             <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Zone</dt><dd className="font-semibold">{zoneName}</dd></div>
//             <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Issuing</dt><dd className="font-semibold"><EspeesAmount value={spaces} /></dd></div>
//             <div className="flex justify-between gap-4"><dt className="text-muted-foreground">New balance</dt><dd className="font-semibold"><EspeesAmount value={(balance?.remaining_spaces ?? 0) + spaces} /></dd></div>
//             {reference.trim() ? <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Reference</dt><dd className="font-semibold break-all">{reference.trim()}</dd></div> : null}
//           </dl>
//           <div className="mt-5 flex flex-wrap justify-end gap-2.5">
//             <button type="button" disabled={issue.isPending} onClick={() => setConfirming(false)} className="h-10 rounded-full border border-border bg-white px-5 text-sm font-semibold hover:bg-muted/40 disabled:opacity-50">Cancel</button>
//             <button type="button" disabled={issue.isPending} onClick={() => issue.mutate()} className="h-10 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50">
//               {issue.isPending ? 'Issuing…' : 'Confirm and issue'}
//             </button>
//           </div>
//         </PaymentDialog>
//       ) : null}
//     </section>
//   )
// }

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, Info, Send, Trophy, Wallet } from 'lucide-react'
import { useState } from 'react'

import espeesLogo from '@/assets/espees.png'
import { allocateZoneSpaces, type ZoneAllocation } from '@/features/allocations/api'
import { NAVY } from '@/features/auth/authStyles'
import { useAuth } from '@/lib/auth-context'
import { cn } from '@/lib/utils'
import { PaymentDialog } from '../PaymentDialog'
import { formatEspees } from '../voucher'
import { btnLg, btnMd, btnOutline, btnPrimary } from './buttonStyles'
import { CardHeading, cardClass } from './CardHeading'
import { EspeesAmount } from './EspeesAmount'
import { refreshPaymentData } from './hqPaymentsData'

const field = 'h-11 w-full rounded-xl border border-border bg-white px-3.5 text-sm outline-none transition-colors focus:border-primary focus:ring-4 focus:ring-primary/10'

interface Props {
  zones: Map<string, string> | undefined
  allocations: ZoneAllocation[] | undefined
  onIssued: (message: string) => void
}

/** HQ issues Espees straight to a zone. Nothing is saved until HQ confirms the summary. */
export function IssueEspeesCard({ zones, allocations, onIssued }: Props) {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const [zoneId, setZoneId] = useState('')
  const [amount, setAmount] = useState('')
  const [reference, setReference] = useState('')
  const [confirming, setConfirming] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const spaces = Number(amount)
  const valid = zoneId !== '' && Number.isInteger(spaces) && spaces > 0
  const balance = allocations?.find((row) => row.zone_id === zoneId)
  const zoneName = zones?.get(zoneId) ?? 'the zone'
  const remainingShare = balance && balance.approved_spaces > 0 ? Math.round((balance.remaining_spaces / balance.approved_spaces) * 100) : 0

  const issue = useMutation({
    mutationFn: () => {
      if (!profile?.id) throw new Error('Your administrator session is unavailable.')
      return allocateZoneSpaces(profile.id, zoneId, spaces, reference)
    },
    onSuccess: async () => {
      setConfirming(false)
      setAmount('')
      setReference('')
      setError(null)
      onIssued(`Issued ${formatEspees(spaces)} to ${zoneName}.`)
      await refreshPaymentData(queryClient)
    },
    onError: (e) => {
      setConfirming(false)
      setError(e instanceof Error ? e.message : 'The Espees could not be issued.')
    },
  })

  return (
    <section aria-labelledby="issue-heading" className={cn(cardClass, 'grid content-start gap-4 p-4 sm:p-5')}>
      <CardHeading id="issue-heading" icon={Trophy} title="Issue Espees to Zone" subtitle="Select a zone and allocate Espees for their use." />

      <form
        className="grid gap-3.5"
        onSubmit={(event) => {
          event.preventDefault()
          setError(null)
          if (valid) setConfirming(true)
        }}
      >
        <div className="grid gap-1.5">
          <label htmlFor="issue-zone" className="text-sm font-medium">Zone</label>
          <div className="relative">
            <select id="issue-zone" value={zoneId} onChange={(event) => setZoneId(event.target.value)} className={cn(field, 'appearance-none pr-10')}>
              <option value="">Select a zone…</option>
              {zones ? [...zones].map(([id, name]) => <option key={id} value={id}>{name}</option>) : null}
            </select>
            <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-3.5 size-4 -translate-y-1/2 text-muted-foreground" />
          </div>
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="issue-amount" className="text-sm font-medium">Amount (Espees)</label>
          <div className="relative">
            <img src={espeesLogo} alt="" aria-hidden className="pointer-events-none absolute top-1/2 left-3 size-5 -translate-y-1/2 object-contain" />
            <input id="issue-amount" type="number" inputMode="numeric" min="1" step="1" placeholder="e.g. 1,000" value={amount} onChange={(event) => setAmount(event.target.value)} className={cn(field, 'pl-10')} />
          </div>
        </div>

        <div className="grid gap-1.5">
          <label htmlFor="issue-reference" className="text-sm font-medium">Reference (Optional)</label>
          <input id="issue-reference" maxLength={120} placeholder="e.g. Q4 allocation" value={reference} onChange={(event) => setReference(event.target.value)} className={field} />
        </div>

        <p className="flex items-start gap-2.5 rounded-xl border border-primary/15 bg-primary/5 px-3.5 py-3 text-xs leading-relaxed text-foreground">
          <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
          The zone will be able to use these Espees for delegate registrations until the balance is exhausted.
        </p>

        {error ? <p role="alert" className="text-sm font-medium text-destructive">{error}</p> : null}

        <button type="submit" disabled={!valid || issue.isPending} className={cn(btnPrimary, btnLg, 'w-full')}>
          <Send aria-hidden className="size-4" />
          Issue Espees
        </button>
      </form>

      <div className="rounded-xl border border-border p-3.5">
        <div className="flex items-center gap-3">
          <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-full bg-blue-500/15 text-blue-600"><Wallet className="size-[18px]" strokeWidth={1.8} /></span>
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">Zone Current Balance</p>
            <p className="font-display text-lg font-bold tabular-nums" style={{ color: NAVY }}>
              {zoneId === '' ? '—' : balance ? <EspeesAmount value={balance.remaining_spaces} /> : allocations ? <EspeesAmount value={0} /> : 'Loading…'}
            </p>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-3">
          <div role="progressbar" aria-label="Share of issued Espees still available" aria-valuemin={0} aria-valuemax={100} aria-valuenow={remainingShare} className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-500" style={{ width: `${remainingShare}%` }} />
          </div>
          <span className="shrink-0 text-xs text-muted-foreground">
            {zoneId === '' ? 'Pick a zone' : balance && balance.approved_spaces > 0 ? `${remainingShare}% remaining` : 'None issued yet'}
          </span>
        </div>
      </div>

      {confirming ? (
        <PaymentDialog open onOpenChange={(open) => { if (!open && !issue.isPending) setConfirming(false) }} title="Issue Espees?" description="Check the details. This adds to the zone's allocation straight away.">
          <dl className="grid gap-2.5 text-sm">
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Zone</dt><dd className="font-semibold">{zoneName}</dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Issuing</dt><dd className="font-semibold"><EspeesAmount value={spaces} /></dd></div>
            <div className="flex justify-between gap-4"><dt className="text-muted-foreground">New balance</dt><dd className="font-semibold"><EspeesAmount value={(balance?.remaining_spaces ?? 0) + spaces} /></dd></div>
            {reference.trim() ? <div className="flex justify-between gap-4"><dt className="text-muted-foreground">Reference</dt><dd className="font-semibold break-all">{reference.trim()}</dd></div> : null}
          </dl>
          <div className="mt-5 flex flex-wrap justify-end gap-2.5">
            <button type="button" disabled={issue.isPending} onClick={() => setConfirming(false)} className={cn(btnOutline, btnMd)}>Cancel</button>
            <button type="button" disabled={issue.isPending} onClick={() => issue.mutate()} className={cn(btnPrimary, btnMd)}>
              {issue.isPending ? 'Issuing…' : 'Confirm and issue'}
            </button>
          </div>
        </PaymentDialog>
      ) : null}
    </section>
  )
}
