import { useQuery } from '@tanstack/react-query'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import type { ParticipantRow } from '@/features/participants/api'
// NOTE: point this at the file that holds DESIGNATION_FEES and feeForDesignation.
// Tip: search the project for "feeForDesignation" and copy the import line the payments page uses.
import { feeForDesignation } from '@/features/payments/fees'
import { DelegateAvatar } from './DelegateAvatar'
import { fetchDelegatePayment, fetchKingsPassHistory } from './details'
import { formatDateTime, kingsPassStatus, paymentStatus, registrationStatus, sourceLabel, toolsPassStatus } from './format'
import { StatusBadge } from './StatusBadge'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-2 border-b border-border py-4 last:border-b-0">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  )
}

function Facts({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[7.5rem_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
      {items.map(([term, value]) => (
        <div key={term} className="contents">
          <dt className="text-muted-foreground">{term}</dt>
          <dd className="break-words">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}

/** Body of the details panel. Give it `key={row.id}` so it resets to Overview for each delegate. */
export function DelegateDetails({ row, tab, onTabChange }: { row: ParticipantRow; tab: string; onTabChange: (tab: string) => void }) {
  const payment = useQuery({ queryKey: ['participants', 'payment', row.id], queryFn: () => fetchDelegatePayment(row.id) })
  const history = useQuery({ queryKey: ['participants', 'kingspass', row.id], queryFn: () => fetchKingsPassHistory(row.id) })

  // The fee a delegate owes comes from their designation. A stored fee on the payment wins if there is one;
  // otherwise use the designation's fee, so it shows even before any payment has been submitted.
  const fee = payment.data?.fee ?? feeForDesignation(row.designation?.trim() ?? null)
  const feeText = fee === undefined || fee === null ? null : `${fee} Espees`
  const noFeeNote = row.designation ? `No fee is set for “${row.designation}”.` : 'This delegate has no designation, so there is no fee yet.'

  const events = [
    { id: 'created', title: 'Registered', note: sourceLabel(row.registration_source), at: row.created_at },
    ...(payment.data?.submission ? [{ id: 'submitted', title: 'Payment submitted', note: null, at: payment.data.submission.created_at }] : []),
    ...(payment.data?.confirmedAt ? [{ id: 'confirmed', title: 'Payment confirmed', note: null, at: payment.data.confirmedAt }] : []),
    ...(history.data ?? []).map((item) => ({
      id: item.id,
      title: item.new_status === 'success' ? 'KingsPass succeeded' : 'KingsPass exported',
      note: item.note,
      at: item.created_at,
    })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))

  return (
    <div className="grid content-start gap-4">
      <div className="flex items-center gap-3">
        <DelegateAvatar id={row.id} first={row.first_name} last={row.surname} className="size-14 text-lg" />
        <div className="grid min-w-0 justify-items-start gap-1">
          <p className="font-semibold break-words">{[row.title, row.first_name, row.surname].filter(Boolean).join(' ')}</p>
          <p className="text-xs text-muted-foreground">{row.designation ?? 'No designation'}</p>
          <StatusBadge {...registrationStatus(row.registration_status)} />
        </div>
      </div>

      <Tabs value={tab} onValueChange={(value) => onTabChange(String(value))}>
        <TabsList className="w-full">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="payment">Payment</TabsTrigger>
          <TabsTrigger value="kingspass">KingsPass</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <Section title="Personal information">
            <Facts
              items={[
                ['Phone', row.phone],
                ['Email', row.email],
                ['KingsChat', row.kingschat_username],
                ['Age group', row.age_group],
                ['Country', row.country],
              ]}
            />
          </Section>
          <Section title="Registration info">
            <Facts
              items={[
                ['Date', formatDateTime(row.created_at)],
                ['Zone', row.zone_name],
                ['Source', sourceLabel(row.registration_source)],
                ['Designation', row.designation],
              ]}
            />
          </Section>
          <Section title="Payment status">
            <div className="flex items-center justify-between gap-3">
              <StatusBadge {...paymentStatus(row.payment_status)} />
              <Button variant="outline" size="sm" onClick={() => onTabChange('payment')}>
                View payment details
              </Button>
            </div>
          </Section>
        </TabsContent>

        <TabsContent value="payment">
          <Section title="Payment">
            {payment.isPending ? <p className="text-sm text-muted-foreground">Loading…</p> : null}
            {payment.isError ? (
              <>
                <p role="alert" className="text-sm text-destructive">Payment details could not be loaded.</p>
                {/* The fee comes from the designation, so it can still be shown */}
                <Facts items={[['Fee', feeText]]} />
              </>
            ) : null}
            {payment.data ? (
              <>
                <Facts
                  items={[
                    ['Status', <StatusBadge {...paymentStatus(row.payment_status)} />],
                    ['Fee', feeText],
                    ['Reference', payment.data.submission?.reference],
                    ['Submitted', payment.data.submission ? formatDateTime(payment.data.submission.created_at) : null],
                    ['Confirmed', payment.data.confirmedAt ? formatDateTime(payment.data.confirmedAt) : null],
                    ['Correction note', payment.data.submission?.correction_note],
                  ]}
                />
                {feeText === null ? <p className="text-sm text-muted-foreground">{noFeeNote}</p> : null}
                {!payment.data.submission ? <p className="text-sm text-muted-foreground">No payment has been submitted for this delegate.</p> : null}
              </>
            ) : null}
          </Section>
        </TabsContent>

        <TabsContent value="kingspass">
          <Section title="KingsPass">
            <Facts
              items={[
                ['Export', <StatusBadge {...kingsPassStatus(row.kingspass_status, row.payment_status)} />],
                ['Exported on', row.kingspass_exported_at ? formatDateTime(row.kingspass_exported_at) : null],
                ['Activation', <StatusBadge {...toolsPassStatus(row.tools_pass_status)} />],
                ['QR code', row.qr_status === 'issued' ? 'Issued' : 'Pending'],
              ]}
            />
          </Section>
        </TabsContent>

        <TabsContent value="activity">
          {history.isError || payment.isError ? <p role="alert" className="pt-4 text-sm text-destructive">Some activity could not be loaded.</p> : null}
          <ol className="grid gap-4 py-4">
            {events.map((event) => (
              <li key={event.id} className="border-l-2 border-border pl-3">
                <p className="text-sm font-medium">{event.title}</p>
                {event.note ? <p className="text-xs">{event.note}</p> : null}
                <time dateTime={event.at} className="text-xs text-muted-foreground">{formatDateTime(event.at)}</time>
              </li>
            ))}
          </ol>
        </TabsContent>
      </Tabs>
    </div>
  )
}