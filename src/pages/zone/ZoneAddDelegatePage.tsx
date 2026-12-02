import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { GlassCard } from '@/components/shared/GlassCard'
import { PageContainer } from '@/components/shared/PageContainer'
import { TEMPLATE_HEADERS, validateImportRow, type ImportRow } from '@/features/imports/validate'
import { useAuth } from '@/lib/auth-context'
import { supabase } from '@/lib/supabase'
import { AGE_RANGES, DESIGNATIONS, TITLES } from '@/types/domain'
import { COUNTS_QUERY_KEY } from '@/features/dashboard/api'

type Fields = Record<(typeof TEMPLATE_HEADERS)[number], string>

const initialFields: Fields = {
  Name: '',
  Surname: '',
  'KingsChat Username': '',
  Designation: '',
  Title: '',
  'Age Range': '',
  'Payment Status': 'No',
}

const inputClass = 'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'

export default function ZoneAddDelegatePage() {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [fields, setFields] = useState<Fields>(initialFields)
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const [saveError, setSaveError] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: async (row: ImportRow) => {
      if (!profile?.zone_id) throw new Error('zone-not-assigned')
      const { error } = await supabase.from('registrations').insert({
        first_name: row.first_name,
        surname: row.surname,
        kingschat_username: row.kingschat_username,
        designation: row.designation,
        title: row.title,
        age_group: row.age_range,
        zone_id: profile.zone_id,
        registration_status: 'registered',
        payment_status: row.payment_status,
        registration_source: 'zone_ui',
      })
      if (error) throw error
    },
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['participants'] }),
        queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
      ])
      navigate(paths.zone.delegates)
    },
    onError: (error) => {
      setSaveError(error instanceof Error ? error.message : 'The delegate could not be saved.')
    },
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSaveError(null)
    const result = validateImportRow(fields)
    setValidationErrors(result.errors)
    if (result.data) save.mutate(result.data)
  }

  return (
    <PageContainer className="grid gap-6 py-10">
      <header>
        <h1 className="text-3xl font-bold">Add Delegate</h1>
        <p className="mt-2 text-muted-foreground">Add a delegate to your assigned zone. The same field validation as bulk upload is applied.</p>
      </header>
      <GlassCard className="max-w-3xl">
        <form className="grid gap-5 sm:grid-cols-2" onSubmit={submit}>
          <label className="grid gap-1.5 text-sm font-medium">
            Name
            <input required className={inputClass} value={fields.Name} onChange={(event) => setFields({ ...fields, Name: event.target.value })} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Surname
            <input required className={inputClass} value={fields.Surname} onChange={(event) => setFields({ ...fields, Surname: event.target.value })} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            KingsChat Username
            <input required className={inputClass} value={fields['KingsChat Username']} onChange={(event) => setFields({ ...fields, 'KingsChat Username': event.target.value })} />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Designation
            <select required className={inputClass} value={fields.Designation} onChange={(event) => setFields({ ...fields, Designation: event.target.value })}>
              <option value="">Select designation</option>
              {DESIGNATIONS.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Title
            <select required className={inputClass} value={fields.Title} onChange={(event) => setFields({ ...fields, Title: event.target.value })}>
              <option value="">Select title</option>
              {TITLES.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Age range
            <select required className={inputClass} value={fields['Age Range']} onChange={(event) => setFields({ ...fields, 'Age Range': event.target.value })}>
              <option value="">Select age range</option>
              {AGE_RANGES.map((option) => <option key={option} value={option}>{option}</option>)}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Payment status
            <select className={inputClass} value={fields['Payment Status']} onChange={(event) => setFields({ ...fields, 'Payment Status': event.target.value })}>
              <option value="No">Unpaid</option>
              <option value="Yes">Paid</option>
            </select>
          </label>
          {validationErrors.length > 0 ? (
            <ul role="alert" className="grid gap-1 text-sm text-destructive sm:col-span-2">
              {validationErrors.map((message) => <li key={message}>{message}</li>)}
            </ul>
          ) : null}
          {saveError ? <p role="alert" className="text-sm text-destructive sm:col-span-2">{saveError}</p> : null}
          <div className="flex flex-wrap gap-3 sm:col-span-2">
            <button type="submit" disabled={save.isPending} className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60">
              {save.isPending ? 'Saving…' : 'Save Delegate'}
            </button>
            <button type="button" onClick={() => navigate(paths.zone.delegates)} className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold">
              Cancel
            </button>
          </div>
        </form>
      </GlassCard>
    </PageContainer>
  )
}
