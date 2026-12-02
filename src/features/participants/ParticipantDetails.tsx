import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { FormField } from '@/components/forms/FormField'
import { Input, Select } from '@/components/forms/controls'
import { Modal } from '@/components/shared/Modal'
import { HQ_STATS_KEY } from '@/features/dashboard/hqApi'
import { setPaymentStatus } from '@/features/payments/api'
import { useZones } from '@/features/registration/useZones'
import { fetchStaff } from '@/features/staff/api'
import { AGE_RANGES, DESIGNATIONS, TITLES, type PaymentStatus, type Registration } from '@/types/domain'
import { fetchParticipantDetail, fetchParticipantHistory, updateParticipant, type HistoryEntry } from './api'
import { participantEditSchema, type ParticipantEditValues } from './editSchema'

const dateTime = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

const FIELD_LABELS: Record<string, string> = {
  first_name: 'name',
  surname: 'surname',
  kingschat_username: 'KingsChat username',
  designation: 'designation',
  title: 'title',
  age_range: 'age range',
  email: 'email',
  phone: 'phone',
  country: 'country',
  church_branch: 'church or branch',
  workshop_interests: 'workshop interests',
  guardian_email: 'guardian email',
  guardian_phone: 'guardian phone',
  consent_acknowledged: 'consent',
}

function describe(entry: HistoryEntry): string {
  const meta = (entry.metadata ?? {}) as Record<string, unknown>
  switch (entry.action) {
    case 'registration.created':
      return meta.source === 'online'
        ? 'Registered through the online form'
        : meta.payment_attestation
          ? 'Added by bulk upload, recorded as paid on the zone’s word'
          : 'Added by bulk upload'
    case 'payment.status_changed':
      return `Payment changed from ${String(meta.from)} to ${String(meta.to)}`
    case 'registration.updated': {
      const fields = Array.isArray(meta.fields) ? meta.fields.map((field) => FIELD_LABELS[String(field)] ?? String(field)) : []
      return `Details edited: ${fields.join(', ')}`
    }
    default:
      return entry.action
  }
}

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div>
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="font-medium">{value && value.trim() !== '' ? value : '–'}</dd>
    </div>
  )
}

interface ParticipantDetailsProps {
  id: string
  onClose: () => void
}

export function ParticipantDetails({ id, onClose }: ParticipantDetailsProps) {
  const queryClient = useQueryClient()
  const [editing, setEditing] = useState(false)
  const detail = useQuery({ queryKey: ['participant', id], queryFn: () => fetchParticipantDetail(id) })
  const history = useQuery({ queryKey: ['participant-history', id], queryFn: () => fetchParticipantHistory(id) })
  const staff = useQuery({ queryKey: ['staff'], queryFn: fetchStaff })
  const zones = useZones()

  const refresh = async () => {
    await Promise.all(
      [['participants'], ['participant', id], ['participant-history', id], HQ_STATS_KEY].map((queryKey) => queryClient.invalidateQueries({ queryKey })),
    )
  }
  const pay = useMutation({ mutationFn: (status: PaymentStatus) => setPaymentStatus(id, status), onSuccess: refresh })

  const person = detail.data
  const zoneName = zones.data?.find((zone) => zone.id === person?.zone_id)?.name ?? '…'
  const actorName = (actorId: string | null) => (actorId ? (staff.data?.find((member) => member.id === actorId)?.full_name ?? 'A staff member') : 'The registration form')

  return (
    <Modal title={person ? `${person.title} ${person.first_name} ${person.surname}` : 'Participant'} onClose={onClose}>
      {detail.isPending ? <p role="status" className="text-muted-foreground">Loading…</p> : null}
      {detail.isError || (detail.isSuccess && !person) ? (
        <p role="alert" className="text-destructive">This participant could not be loaded.</p>
      ) : null}

      {person ? (
        <div className="grid gap-8">
          <section aria-labelledby="pd-payment" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-white/60 p-4">
            <div>
              <h3 id="pd-payment" className="text-sm text-muted-foreground">Payment</h3>
              <p className="text-lg font-bold">{person.payment_status === 'paid' ? 'Paid' : 'Unpaid'}</p>
            </div>
            <button
              type="button"
              disabled={pay.isPending}
              onClick={() => pay.mutate(person.payment_status === 'paid' ? 'unpaid' : 'paid')}
              className="rounded-full border border-border bg-white px-4 py-2 text-sm font-semibold hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
            >
              {person.payment_status === 'paid' ? 'Mark unpaid' : 'Mark paid'}
            </button>
            {pay.isError ? <p role="alert" className="w-full text-sm font-medium text-destructive">The payment status could not be changed.</p> : null}
          </section>

          <section aria-labelledby="pd-details">
            <div className="flex items-center justify-between gap-3">
              <h3 id="pd-details" className="text-lg font-bold">Details</h3>
              {editing ? null : (
                <button type="button" onClick={() => setEditing(true)} className="text-sm font-semibold text-primary underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-ring">
                  Edit name and category
                </button>
              )}
            </div>
            {editing ? (
              <EditForm person={person} onCancel={() => setEditing(false)} onSaved={async () => { await refresh(); setEditing(false) }} />
            ) : (
              <dl className="mt-3 grid gap-4 sm:grid-cols-2">
                <Row label="Name" value={`${person.first_name} ${person.surname}`} />
                <Row label="KingsChat username" value={person.kingschat_username} />
                <Row label="Title" value={person.title} />
                <Row label="Designation" value={person.designation} />
                <Row label="Age range" value={person.age_range} />
                <Row label="Zone" value={zoneName} />
                <Row label="Registered" value={`${person.source === 'online' ? 'Online form' : 'Zone bulk upload'}, ${dateTime.format(new Date(person.created_at))}`} />
              </dl>
            )}
          </section>

          <section aria-labelledby="pd-contact">
            <h3 id="pd-contact" className="text-lg font-bold">Contact and guardian</h3>
            {person.source === 'bulk_upload' ? (
              <p className="mt-2 text-sm text-muted-foreground">Contact and guardian details are not collected in zone bulk uploads.</p>
            ) : null}
            <dl className="mt-3 grid gap-4 sm:grid-cols-2">
              <Row label="Email" value={person.email} />
              <Row label="Phone" value={person.phone} />
              <Row label="Country" value={person.country} />
              <Row label="Church or branch" value={person.church_branch} />
              <Row label="Workshop interests" value={person.workshop_interests?.join(', ')} />
              <Row label="Guardian email" value={person.guardian_email} />
              <Row label="Guardian phone" value={person.guardian_phone} />
              <Row label="Consent confirmed" value={person.consent_acknowledged === null ? null : person.consent_acknowledged ? 'Yes' : 'No'} />
            </dl>
          </section>

          <section aria-labelledby="pd-history">
            <h3 id="pd-history" className="text-lg font-bold">History</h3>
            {history.isPending ? <p className="mt-2 text-muted-foreground">Loading…</p> : null}
            {history.isError ? <p role="alert" className="mt-2 text-destructive">The history could not be loaded.</p> : null}
            {history.data?.length === 0 ? <p className="mt-2 text-muted-foreground">No history recorded.</p> : null}
            <ol className="mt-3 grid gap-3">
              {history.data?.map((entry) => (
                <li key={entry.id} className="rounded-2xl border border-border bg-white/50 px-4 py-3 text-sm">
                  <p className="font-medium">{describe(entry)}</p>
                  <p className="text-muted-foreground">
                    {actorName(entry.actor_id)} · {dateTime.format(new Date(entry.created_at))}
                  </p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      ) : null}
    </Modal>
  )
}

function EditForm({ person, onCancel, onSaved }: { person: Registration; onCancel: () => void; onSaved: () => Promise<void> }) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ParticipantEditValues>({
    resolver: zodResolver(participantEditSchema),
    defaultValues: {
      firstName: person.first_name,
      surname: person.surname,
      kingschatUsername: person.kingschat_username,
      designation: person.designation,
      title: person.title,
      ageRange: person.age_range,
    },
  })
  const save = useMutation({
    mutationFn: (values: ParticipantEditValues) =>
      updateParticipant(person.id, {
        first_name: values.firstName.trim(),
        surname: values.surname.trim(),
        kingschat_username: values.kingschatUsername.trim().replace(/^@+/, ''),
        designation: values.designation,
        title: values.title,
        age_range: values.ageRange,
      }),
    onSuccess: onSaved,
  })

  return (
    <form noValidate onSubmit={handleSubmit((values) => save.mutate(values))} className="mt-3 grid gap-4 sm:grid-cols-2">
      <FormField id="edit-firstName" label="Name" error={errors.firstName?.message}>
        {(control) => <Input {...control} {...register('firstName')} />}
      </FormField>
      <FormField id="edit-surname" label="Surname" error={errors.surname?.message}>
        {(control) => <Input {...control} {...register('surname')} />}
      </FormField>
      <FormField id="edit-kingschat" label="KingsChat Username" error={errors.kingschatUsername?.message}>
        {(control) => <Input {...control} autoCapitalize="none" spellCheck={false} {...register('kingschatUsername')} />}
      </FormField>
      <FormField id="edit-title" label="Title" error={errors.title?.message}>
        {(control) => (
          <Select {...control} {...register('title')}>
            {TITLES.map((title) => <option key={title} value={title}>{title}</option>)}
          </Select>
        )}
      </FormField>
      <FormField id="edit-designation" label="Designation" error={errors.designation?.message}>
        {(control) => (
          <Select {...control} {...register('designation')}>
            {DESIGNATIONS.map((designation) => <option key={designation} value={designation}>{designation}</option>)}
          </Select>
        )}
      </FormField>
      <FormField id="edit-ageRange" label="Age range" error={errors.ageRange?.message}>
        {(control) => (
          <Select {...control} {...register('ageRange')}>
            {AGE_RANGES.map((range) => <option key={range} value={range}>{range}</option>)}
          </Select>
        )}
      </FormField>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        {save.isError ? <p role="alert" className="w-full text-sm font-medium text-destructive">The changes could not be saved. Please try again.</p> : null}
        <button type="submit" disabled={save.isPending} className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60">
          {save.isPending ? 'Saving…' : 'Save changes'}
        </button>
        <button type="button" onClick={onCancel} disabled={save.isPending} className="rounded-full border border-border bg-white/60 px-5 py-2.5 text-sm font-semibold hover:bg-white">
          Cancel
        </button>
      </div>
    </form>
  )
}
