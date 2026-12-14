// import { useMutation, useQueryClient } from '@tanstack/react-query'
// import { useState, type FormEvent } from 'react'
// import { useNavigate } from 'react-router-dom'
// import { paths } from '@/app/router/paths'
// import { GlassCard } from '@/components/shared/GlassCard'
// import { PageContainer } from '@/components/shared/PageContainer'
// import { TEMPLATE_HEADERS, validateImportRow, type ImportRow } from '@/features/imports/validate'
// import { useAuth } from '@/lib/auth-context'
// import { supabase } from '@/lib/supabase'
// import { AGE_RANGES, DESIGNATIONS, TITLES } from '@/types/domain'
// import { COUNTS_QUERY_KEY } from '@/features/dashboard/api'

// type Fields = Record<(typeof TEMPLATE_HEADERS)[number], string>

// const initialFields: Fields = {
//   Name: '',
//   Surname: '',
//   'KingsChat Username': '',
//   Designation: '',
//   Title: '',
//   'Age Range': '',
//   'Payment Status': 'No',
// }

// const inputClass = 'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10'

// export default function ZoneAddDelegatePage() {
//   const { profile } = useAuth()
//   const queryClient = useQueryClient()
//   const navigate = useNavigate()
//   const [fields, setFields] = useState<Fields>(initialFields)
//   const [validationErrors, setValidationErrors] = useState<string[]>([])
//   const [saveError, setSaveError] = useState<string | null>(null)

//   const save = useMutation({
//     mutationFn: async (row: ImportRow) => {
//       if (!profile?.zone_id) throw new Error('zone-not-assigned')
//       const { error } = await supabase.from('registrations').insert({
//         first_name: row.first_name,
//         surname: row.surname,
//         kingschat_username: row.kingschat_username,
//         designation: row.designation,
//         title: row.title,
//         age_group: row.age_range,
//         zone_id: profile.zone_id,
//         registration_status: 'registered',
//         payment_status: row.payment_status,
//         registration_source: 'zone_ui',
//       })
//       if (error) throw error
//     },
//     onSuccess: async () => {
//       await Promise.all([
//         queryClient.invalidateQueries({ queryKey: ['participants'] }),
//         queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
//       ])
//       navigate(paths.zone.delegates)
//     },
//     onError: (error) => {
//       setSaveError(error instanceof Error ? error.message : 'The delegate could not be saved.')
//     },
//   })

//   function submit(event: FormEvent<HTMLFormElement>) {
//     event.preventDefault()
//     setSaveError(null)
//     const result = validateImportRow(fields)
//     setValidationErrors(result.errors)
//     if (result.data) save.mutate(result.data)
//   }

//   return (
//     <PageContainer className="grid gap-6 py-10">
//       <header>
//         <h1 className="text-3xl font-bold">Add Delegate</h1>
//         <p className="mt-2 text-muted-foreground">Add a delegate to your assigned zone. The same field validation as bulk upload is applied.</p>
//       </header>
//       <GlassCard className="max-w-3xl">
//         <form className="grid gap-5 sm:grid-cols-2" onSubmit={submit}>
//           <label className="grid gap-1.5 text-sm font-medium">
//             Name
//             <input required className={inputClass} value={fields.Name} onChange={(event) => setFields({ ...fields, Name: event.target.value })} />
//           </label>
//           <label className="grid gap-1.5 text-sm font-medium">
//             Surname
//             <input required className={inputClass} value={fields.Surname} onChange={(event) => setFields({ ...fields, Surname: event.target.value })} />
//           </label>
//           <label className="grid gap-1.5 text-sm font-medium">
//             KingsChat Username
//             <input required className={inputClass} value={fields['KingsChat Username']} onChange={(event) => setFields({ ...fields, 'KingsChat Username': event.target.value })} />
//           </label>
//           <label className="grid gap-1.5 text-sm font-medium">
//             Designation
//             <select required className={inputClass} value={fields.Designation} onChange={(event) => setFields({ ...fields, Designation: event.target.value })}>
//               <option value="">Select designation</option>
//               {DESIGNATIONS.map((option) => <option key={option} value={option}>{option}</option>)}
//             </select>
//           </label>
//           <label className="grid gap-1.5 text-sm font-medium">
//             Title
//             <select required className={inputClass} value={fields.Title} onChange={(event) => setFields({ ...fields, Title: event.target.value })}>
//               <option value="">Select title</option>
//               {TITLES.map((option) => <option key={option} value={option}>{option}</option>)}
//             </select>
//           </label>
//           <label className="grid gap-1.5 text-sm font-medium">
//             Age range
//             <select required className={inputClass} value={fields['Age Range']} onChange={(event) => setFields({ ...fields, 'Age Range': event.target.value })}>
//               <option value="">Select age range</option>
//               {AGE_RANGES.map((option) => <option key={option} value={option}>{option}</option>)}
//             </select>
//           </label>
//           <label className="grid gap-1.5 text-sm font-medium">
//             Payment status
//             <select className={inputClass} value={fields['Payment Status']} onChange={(event) => setFields({ ...fields, 'Payment Status': event.target.value })}>
//               <option value="No">Unpaid</option>
//               <option value="Yes">Paid</option>
//             </select>
//           </label>
//           {validationErrors.length > 0 ? (
//             <ul role="alert" className="grid gap-1 text-sm text-destructive sm:col-span-2">
//               {validationErrors.map((message) => <li key={message}>{message}</li>)}
//             </ul>
//           ) : null}
//           {saveError ? <p role="alert" className="text-sm text-destructive sm:col-span-2">{saveError}</p> : null}
//           <div className="flex flex-wrap gap-3 sm:col-span-2">
//             <button type="submit" disabled={save.isPending} className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground disabled:opacity-60">
//               {save.isPending ? 'Saving…' : 'Save Delegate'}
//             </button>
//             <button type="button" onClick={() => navigate(paths.zone.delegates)} className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold">
//               Cancel
//             </button>
//           </div>
//         </form>
//       </GlassCard>
//     </PageContainer>
//   )
// }

import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ChevronDown, UserPlus, X } from 'lucide-react'
import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { COUNTS_QUERY_KEY } from '@/features/dashboard/api'
import { TEMPLATE_HEADERS, validateImportRow, type ImportRow } from '@/features/imports/validate'
import { useAuth } from '@/lib/auth-context'
import { supabase } from '@/lib/supabase'
import { AGE_RANGES, DESIGNATIONS, TITLES } from '@/types/domain'

type Fields = Record<(typeof TEMPLATE_HEADERS)[number], string>

const initialFields: Fields = {
  Surname: '',
  Name: '',
  Title: '',
  Designation: '',
  'KingsChat Username': '',
  'Phone Number': '',
  Email: '',
  'Age Range': '',
}

const inputClass =
  'h-11 w-full rounded-full border border-border bg-white px-4 text-base outline-none transition placeholder:text-muted-foreground focus:border-primary focus:ring-4 focus:ring-primary/10 sm:text-sm'

function Field({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <label className={`grid gap-1.5 text-sm font-medium ${className ?? ''}`}>
      {label}
      {children}
    </label>
  )
}

function SelectBox({ children }: { children: ReactNode }) {
  return (
    <div className="relative">
      {children}
      <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-4 z-10 size-4 -translate-y-1/2 text-muted-foreground" />
    </div>
  )
}

export default function ZoneAddDelegatePage() {
  const { profile } = useAuth()
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  const [fields, setFields] = useState<Fields>(initialFields)
  const [validationErrors, setValidationErrors] = useState<string[]>([])
  const [saveError, setSaveError] = useState<string | null>(null)

  const close = () => navigate(paths.zone.delegates)

  // Escape closes the modal, like any dialog
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') navigate(paths.zone.delegates)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [navigate])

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
        phone: row.phone,
        email: row.email,
        zone_id: profile.zone_id,
        registration_status: 'registered',
        payment_status: 'unpaid',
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

  const set = (key: keyof Fields) => (event: { target: { value: string } }) => setFields({ ...fields, [key]: event.target.value })

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-slate-900/10 p-4 backdrop-blur-md"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) close()
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-delegate-title"
        className="flex max-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col overflow-hidden rounded-3xl border border-border bg-white shadow-[0_24px_80px_rgb(20_23_43/0.18)]"
      >
        <form className="flex min-h-0 flex-col" onSubmit={submit}>
          {/* Header */}
          <div className="flex items-start justify-between gap-4 px-6 pt-6 pb-2">
            <div>
              <h1 id="add-delegate-title" className="text-xl font-bold">
                Add delegate
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">Add a delegate to your zone. The same checks as bulk upload apply.</p>
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Close"
              className="-mt-1 -mr-2 grid size-9 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              <X aria-hidden className="size-5" />
            </button>
          </div>

          {/* Scrollable body */}
          <div className="grid min-h-0 gap-4 overflow-y-auto px-6 py-4 sm:grid-cols-2">
            <Field label="Name">
              <input required autoFocus placeholder="e.g. Samuel" className={inputClass} value={fields.Name} onChange={set('Name')} />
            </Field>
            <Field label="Surname">
              <input required placeholder="e.g. Godstime" className={inputClass} value={fields.Surname} onChange={set('Surname')} />
            </Field>

            <Field label="KingsChat Username" className="sm:col-span-2">
              <input required placeholder="Without the @" className={inputClass} value={fields['KingsChat Username']} onChange={set('KingsChat Username')} />
            </Field>

            <Field label="Phone Number" className="sm:col-span-2">
              <input required type="tel" placeholder="e.g. +2348012345678" className={inputClass} value={fields['Phone Number']} onChange={set('Phone Number')} />
            </Field>

            <Field label="Email Address" className="sm:col-span-2">
              <input required type="email" placeholder="e.g. name@church.org" className={inputClass} value={fields.Email} onChange={set('Email')} />
            </Field>

            <Field label="Title">
              <SelectBox>
                <select required className={`${inputClass} appearance-none pr-10`} value={fields.Title} onChange={set('Title')}>
                  <option value="">Select title</option>
                  {TITLES.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </SelectBox>
            </Field>
            <Field label="Designation">
              <SelectBox>
                <select required className={`${inputClass} appearance-none pr-10`} value={fields.Designation} onChange={set('Designation')}>
                  <option value="">Select designation</option>
                  {DESIGNATIONS.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </SelectBox>
            </Field>

            <Field label="Age range">
              <SelectBox>
                <select required className={`${inputClass} appearance-none pr-10`} value={fields['Age Range']} onChange={set('Age Range')}>
                  <option value="">Select age range</option>
                  {AGE_RANGES.map((option) => (
                    <option key={option} value={option}>
                      {option}
                    </option>
                  ))}
                </select>
              </SelectBox>
            </Field>

            {validationErrors.length > 0 ? (
              <ul role="alert" className="grid gap-1 text-sm text-destructive sm:col-span-2">
                {validationErrors.map((message) => (
                  <li key={message}>{message}</li>
                ))}
              </ul>
            ) : null}
            {saveError ? (
              <p role="alert" className="text-sm text-destructive sm:col-span-2">
                {saveError}
              </p>
            ) : null}
          </div>

          {/* Footer */}
          <div className="flex flex-col-reverse gap-2.5 border-t border-border px-6 py-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={close}
              className="h-11 rounded-full border border-border px-5 text-sm font-semibold transition-colors hover:bg-muted/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={save.isPending}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60"
            >
              <UserPlus aria-hidden className="size-4" />
              {save.isPending ? 'Saving…' : 'Save delegate'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}