import { useMutation, useQuery } from '@tanstack/react-query'
import { Pencil } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DelegateAvatar } from '@/features/delegates/DelegateAvatar'
import { fetchKingsPassHistory } from '@/features/delegates/details'
import { formatDateTime, paymentStatus, registrationStatus, sourceLabel } from '@/features/delegates/format'
import { StatusBadge } from '@/features/delegates/StatusBadge'
import { updateDelegateContact } from './api'
import { PassBadge, STATUS, type Issuance, type PassRow } from './status'

type Editable = 'phone' | 'email' | 'kingschat_username'

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="grid gap-2 border-b border-border py-4 last:border-b-0">
      <h3 className="text-sm font-semibold">{title}</h3>
      {children}
    </section>
  )
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[7.5rem_minmax(0,1fr)] items-center gap-x-3 text-sm">
      <dt className="text-muted-foreground">{term}</dt>
      <dd className="min-w-0 break-words">{children || '—'}</dd>
    </div>
  )
}

/** Read-only until the pencil is pressed. */
function EditableFact({ term, field, delegate, onSaved }: { term: string; field: Editable; delegate: PassRow; onSaved: () => void }) {
  const [draft, setDraft] = useState<string | null>(null)
  const save = useMutation({
    mutationFn: () =>
      updateDelegateContact(delegate.id, {
        first_name: delegate.first_name,
        surname: delegate.surname,
        phone: delegate.phone ?? '',
        email: delegate.email ?? '',
        kingschat_username: delegate.kingschat_username ?? '',
        [field]: draft ?? '',
      }),
    onSuccess: () => {
      setDraft(null)
      onSaved()
    },
  })

  return (
    <Fact term={term}>
      {draft === null ? (
        <span className="flex items-center justify-between gap-2">
          <span className="min-w-0 break-all">{delegate[field] ?? '—'}</span>
          <button type="button" aria-label={`Edit ${term}`} onClick={() => setDraft(delegate[field] ?? '')} className="rounded-full p-1.5 text-primary hover:bg-primary/10">
            <Pencil aria-hidden className="size-3.5" />
          </button>
        </span>
      ) : (
        <span className="grid gap-1.5">
          <input autoFocus aria-label={term} value={draft} onChange={(e) => setDraft(e.target.value)} className="h-9 w-full rounded-lg border border-input px-2.5 outline-none focus:border-primary" />
          <span className="flex gap-2">
            <Button size="sm" disabled={save.isPending} onClick={() => save.mutate()}>{save.isPending ? 'Saving…' : 'Save'}</Button>
            <Button size="sm" variant="outline" onClick={() => { setDraft(null); save.reset() }}>Cancel</Button>
          </span>
          {save.isError && <span role="alert" className="text-xs text-destructive">{save.error.message}</span>}
        </span>
      )}
    </Fact>
  )
}

interface Props {
  delegate: PassRow
  attempts: Issuance[]
  busy: boolean
  onSaved: () => void
  onIssue: () => void
  onMarkIssued: () => void
}

/** Body of the details slider. Mount with key={delegate.id} so it resets for each delegate. */
export function DelegatePanel({ delegate, attempts, busy, onSaved, onIssue, onMarkIssued }: Props) {
  const [tab, setTab] = useState('overview')
  const history = useQuery({ queryKey: ['participants', 'kingspass', delegate.id], queryFn: () => fetchKingsPassHistory(delegate.id) })
  const events = [
    { id: 'created', title: 'Registered', note: sourceLabel(delegate.registration_source), at: delegate.created_at },
    ...(history.data ?? []).map((h) => ({ id: h.id, title: h.new_status === 'success' ? 'Kings Pass issued' : 'Kings Pass exported', note: h.note, at: h.created_at })),
    ...attempts.filter((a) => !a.success).map((a) => ({ id: a.id, title: 'Issuance failed', note: a.error_message, at: a.created_at })),
  ].sort((a, b) => Date.parse(b.at) - Date.parse(a.at))

  return (
    <div className="grid content-start gap-4">
      <div className="flex items-center gap-3">
        <DelegateAvatar id={delegate.id} first={delegate.first_name} last={delegate.surname} className="size-14 text-lg" />
        <div className="grid min-w-0 justify-items-start gap-1">
          <p className="font-semibold break-words">{[delegate.title, delegate.first_name, delegate.surname].filter(Boolean).join(' ')}</p>
          <p className="text-xs text-muted-foreground">{delegate.designation ?? 'No designation'}</p>
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge {...registrationStatus(delegate.registration_status)} />
            <PassBadge status={delegate.pass} />
          </div>
        </div>
      </div>

      <Tabs value={tab} onValueChange={(value) => setTab(String(value))}>
        <TabsList className="w-full">
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="kingspass">KingsPass</TabsTrigger>
          <TabsTrigger value="activity">Activity</TabsTrigger>
        </TabsList>

        <TabsContent value="overview">
          <Section title="Personal information">
            <dl className="grid gap-2">
              <EditableFact term="Phone" field="phone" delegate={delegate} onSaved={onSaved} />
              <EditableFact term="Email" field="email" delegate={delegate} onSaved={onSaved} />
              <EditableFact term="KingsChat" field="kingschat_username" delegate={delegate} onSaved={onSaved} />
              <Fact term="Age group">{delegate.age_group}</Fact>
              <Fact term="Country">{delegate.country}</Fact>
            </dl>
          </Section>
          <Section title="Registration info">
            <dl className="grid gap-2">
              <Fact term="Date">{formatDateTime(delegate.created_at)}</Fact>
              <Fact term="Zone">{delegate.zone_name}</Fact>
              <Fact term="Source">{sourceLabel(delegate.registration_source)}</Fact>
              <Fact term="Designation">{delegate.designation}</Fact>
              <Fact term="Payment"><StatusBadge {...paymentStatus(delegate.payment_status)} /></Fact>
            </dl>
          </Section>
        </TabsContent>

        <TabsContent value="kingspass">
          <Section title="KingsPass">
            <div className={`rounded-xl p-3 text-sm ${STATUS[delegate.pass].tone}`}>
              <p className="font-semibold">{delegate.pass === 'failed' ? 'The API rejected this delegate' : STATUS[delegate.pass].label}</p>
              <p>{delegate.reason}</p>
            </div>
            <dl className="grid gap-2">
              <Fact term="QR code">{delegate.qr_status === 'issued' ? 'Issued' : 'Pending'}</Fact>
              <Fact term="Exported on">{delegate.kingspass_exported_at ? formatDateTime(delegate.kingspass_exported_at) : null}</Fact>
              <Fact term="Attempts">{String(attempts.length)}</Fact>
            </dl>
          </Section>
        </TabsContent>

        <TabsContent value="activity">
          {history.isError && <p role="alert" className="pt-4 text-sm text-destructive">Some activity could not be loaded.</p>}
          <ol className="grid gap-4 py-4">
            {events.map((event) => (
              <li key={event.id} className="border-l-2 border-border pl-3">
                <p className="text-sm font-medium">{event.title}</p>
                {event.note && <p className="text-xs">{event.note}</p>}
                <time dateTime={event.at} className="text-xs text-muted-foreground">{formatDateTime(event.at)}</time>
              </li>
            ))}
          </ol>
        </TabsContent>
      </Tabs>

      {delegate.pass !== 'issued' && (
        <div className="grid gap-2 border-t border-border pt-4">
          <Button disabled={busy || delegate.pass === 'attention'} onClick={onIssue} className="rounded-full">{delegate.pass === 'failed' ? 'Retry issuance' : 'Issue Kings Pass'}</Button>
          <Button variant="outline" disabled={busy} onClick={onMarkIssued} className="rounded-full">Mark as issued manually</Button>
        </div>
      )}
    </div>
  )
}