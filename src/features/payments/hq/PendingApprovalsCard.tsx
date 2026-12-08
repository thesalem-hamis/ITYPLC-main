import { Bell, Check, X } from 'lucide-react'
import { useState } from 'react'

import { BLUE } from '@/features/auth/authStyles'
import { cn } from '@/lib/utils'
import { btnDanger, btnPrimary, btnSm } from './buttonStyles'
import { CardHeading, cardClass } from './CardHeading'
import { EspeesAmount } from './EspeesAmount'
import { ZoneChip } from './ZoneChip'
import { formatDate, formatTime, type PendingItem } from './hqPaymentsData'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'
const COLLAPSED = 5

interface Props {
  items: PendingItem[] | undefined
  zones: Map<string, string> | undefined
  loading: boolean
  failed: boolean
  onApprove: (item: PendingItem) => void
  /** Reject a top-up, or return a delegate batch to the zone for correction */
  onDecline: (item: PendingItem) => void
}

function Actions({ item, onApprove, onDecline }: { item: PendingItem; onApprove: Props['onApprove']; onDecline: Props['onDecline'] }) {
  const locked = item.kind === 'batch' && item.awaitingCorrection
  const label = item.kind === 'batch' ? 'Return' : 'Reject'
  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        disabled={locked}
        title={locked ? 'Waiting for the zone to resubmit' : undefined}
        onClick={() => onApprove(item)}
        className={cn(btnPrimary, btnSm)}
      >
        <Check aria-hidden className="size-4" strokeWidth={2.5} />
        Approve
      </button>
      <button
        type="button"
        disabled={locked}
        title={item.kind === 'batch' ? 'Send back to the zone for correction. The payment stays pending.' : undefined}
        onClick={() => onDecline(item)}
        className={cn(btnDanger, btnSm)}
      >
        <X aria-hidden className="size-4" strokeWidth={2.5} />
        {label}
      </button>
    </div>
  )
}

const typeTone = (item: PendingItem) =>
  item.kind === 'topup'
    ? 'border-violet-600/20 bg-violet-50 text-violet-700'
    : item.awaitingCorrection
      ? 'border-amber-600/20 bg-amber-50 text-amber-700'
      : 'border-blue-600/20 bg-blue-50 text-blue-700'

/** Payment type as a small pill under the zone name */
function TypePill({ item, label }: { item: PendingItem; label: string }) {
  return <span className={cn('inline-flex max-w-full items-center rounded-full border px-2 py-0.5 text-[11px] font-medium', typeTone(item))}><span className="truncate">{label}</span></span>
}

export function PendingApprovalsCard({ items, zones, loading, failed, onApprove, onDecline }: Props) {
  const [all, setAll] = useState(false)
  const shown = all ? (items ?? []) : (items ?? []).slice(0, COLLAPSED)
  const zoneName = (id: string) => zones?.get(id) ?? 'Zone'
  const typeLabel = (item: PendingItem) =>
    item.kind === 'topup' ? 'Espee top-up' : item.awaitingCorrection ? 'Delegate payment · awaiting correction' : 'Delegate payment'

  return (
    <section aria-labelledby="pending-heading" className={cn(cardClass, '@container p-4 sm:p-5')}>
      <CardHeading id="pending-heading" icon={Bell} title="Pending Payment Approvals" subtitle="Review and approve payment submissions from zones.">
        {items && items.length > COLLAPSED ? (
          <button type="button" onClick={() => setAll((v) => !v)} className={cn('text-xs font-semibold hover:underline', focusRing)} style={{ color: BLUE }}>
            {all ? 'Show fewer' : `View All (${items.length}) →`}
          </button>
        ) : null}
      </CardHeading>

      {failed ? <p role="alert" className="mt-5 text-sm text-destructive">Pending payments could not be loaded.</p> : null}
      {loading ? <p role="status" className="mt-5 text-sm text-muted-foreground">Loading payments…</p> : null}
      {items && items.length === 0 ? <p className="mt-5 rounded-xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted-foreground">No payments are waiting for approval.</p> : null}

      {shown.length > 0 ? (
        <>
          {/* Narrow card: one block per payment */}
          <ul className="mt-4 grid gap-3 lg:hidden" aria-label="Pending payments">
            {shown.map((item) => (
              <li key={`${item.kind}-${item.id}`} className="grid gap-3 rounded-xl border border-border p-3">
                <div className="flex items-start justify-between gap-3">
                  <ZoneChip id={item.zoneId} name={zoneName(item.zoneId)} sub={<TypePill item={item} label={typeLabel(item)} />} className="flex-1" />
                  <EspeesAmount value={item.received} className="shrink-0 font-semibold" />
                </div>
                {item.kind === 'batch' && item.received !== item.expected ? <p className="flex items-center gap-1 text-xs font-medium text-amber-700">Expected <EspeesAmount value={item.expected} className="gap-1" /></p> : null}
                <p className="text-xs text-muted-foreground">
                  {item.reference ? <span className="break-all">{item.reference} · </span> : null}
                  {formatDate(item.at)} • {formatTime(item.at)}
                </p>
                <Actions item={item} onApprove={onApprove} onDecline={onDecline} />
              </li>
            ))}
          </ul>

          {/* Wide card: table */}
          <div className="mt-4 hidden overflow-x-auto rounded-xl border border-border lg:block">
            <table className="w-full table-fixed text-left text-[12px] 2xl:text-[13px]">
              <caption className="sr-only">Payments waiting for approval</caption>
              <thead>
                <tr className="divide-x divide-border border-b border-border bg-muted/40 text-xs font-semibold text-slate-700">
                  <th scope="col" className="px-2.5 py-3 2xl:px-3 w-[30%]">Zone</th>
                  <th scope="col" className="px-2.5 py-3 2xl:px-3 w-[17%]">Amount Received</th>
                  <th scope="col" className="px-2.5 py-3 2xl:px-3 w-[12%]">Reference</th>
                  <th scope="col" className="px-2.5 py-3 2xl:px-3 w-[20%]">Submitted On</th>
                  <th scope="col" className="px-2.5 py-3 2xl:px-3 w-[21%]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {shown.map((item) => (
                  <tr key={`${item.kind}-${item.id}`} className="divide-x divide-border align-middle transition-colors hover:bg-muted/30">
                    <td className="px-2.5 py-3 2xl:px-3"><ZoneChip wrap id={item.zoneId} name={zoneName(item.zoneId)} sub={<TypePill item={item} label={typeLabel(item)} />} /></td>
                    <td className="px-2.5 py-3 2xl:px-3">
                      <EspeesAmount value={item.received} className="flex-wrap font-semibold" />
                      {item.kind === 'batch' && item.received !== item.expected ? <p className="flex items-center gap-1 text-xs font-medium text-amber-700">Expected <EspeesAmount value={item.expected} className="gap-1" /></p> : null}
                    </td>
                    <td className="truncate px-2.5 py-3 text-muted-foreground 2xl:px-3" title={item.reference ?? undefined}>{item.reference ?? '—'}</td>
                    <td className="px-2.5 py-3 2xl:px-3">
                      <p>{formatDate(item.at)} • {formatTime(item.at)}</p>
                    </td>
                    <td className="px-2.5 py-3 2xl:px-3"><Actions item={item} onApprove={onApprove} onDecline={onDecline} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
    </section>
  )
}
