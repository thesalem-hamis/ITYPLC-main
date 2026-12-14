import { ArrowLeft, Check, FileSpreadsheet, LoaderCircle, PartyPopper } from 'lucide-react'
import { useState } from 'react'

import { cn } from '@/lib/utils'
import { card, glassButton, primaryButton } from './importStyles'
import type { ImportRow, ParsedFile, PreviewRow } from './validate'

export interface ImportRequestDetails {
  rows: ImportRow[]
  rowsInFile: number
  rowsRejected: number
  rowsSkipped: number
  /** Rows that had errors, so they can be offered for download afterwards */
  rejected: PreviewRow[]
}

interface ReviewStepProps {
  fileName: string
  parsed: ParsedFile
  onBack: () => void
  onImport: (details: ImportRequestDetails) => void
  saving: boolean
  saveError: boolean
}

const rowName = (row: PreviewRow) => (row.data ? `${row.data.first_name} ${row.data.surname}` : `${row.cells[1] ?? ''} ${row.cells[0] ?? ''}`.trim() || '(blank)')

interface RowCheckProps {
  row: PreviewRow
  included: boolean
  onToggle: (checked: boolean) => void
  /** Bigger tap target for phones */
  roomy?: boolean
}

/** The "Check" result for one row: its errors, a duplicate warning with an opt-in, or a Ready badge. */
function RowCheck({ row, included, onToggle, roomy = false }: RowCheckProps) {
  if (!row.data) {
    return (
      <ul className="list-disc pl-4 text-rose-700">
        {row.errors.map((message) => (
          <li key={message}>{message}</li>
        ))}
      </ul>
    )
  }

  if (row.duplicates.length > 0) {
    return (
      <div className="text-amber-800">
        <ul className="list-disc pl-4">
          {row.duplicates.map((match) => (
            <li key={match.description}>{match.description}</li>
          ))}
        </ul>
        <label className={cn('flex items-center gap-2.5 font-medium text-foreground', roomy ? 'mt-2 min-h-11' : 'mt-1.5')}>
          <input
            type="checkbox"
            className={cn('accent-primary', roomy ? 'size-5' : 'size-4')}
            checked={included}
            onChange={(event) => onToggle(event.target.checked)}
            aria-label={`Import anyway: row ${row.rowNumber}`}
          />
          Import anyway
        </label>
      </div>
    )
  }

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-600/20 ring-inset">
      <Check aria-hidden className="size-3" strokeWidth={2.5} />
      Ready
    </span>
  )
}

export function ReviewStep({ fileName, parsed, onBack, onImport, saving, saveError }: ReviewStepProps) {
  const [included, setIncluded] = useState<ReadonlySet<number>>(new Set())
  const [onlyAttention, setOnlyAttention] = useState(false)

  const rows = parsed.rows
  const clean = rows.filter((row) => row.data && row.duplicates.length === 0)
  const review = rows.filter((row) => row.data && row.duplicates.length > 0)
  const errors = rows.filter((row) => !row.data)
  const toImport = [...clean, ...review.filter((row) => included.has(row.rowNumber))]
  const skipped = review.length - (toImport.length - clean.length)
  const shown = onlyAttention ? rows.filter((row) => !row.data || row.duplicates.length > 0) : rows

  const stats: { label: string; value: number; tone: string }[] = [
    { label: 'Ready to import', value: clean.length, tone: clean.length > 0 ? 'text-emerald-600' : '' },
    { label: 'Possible duplicates', value: review.length, tone: review.length > 0 ? 'text-amber-600' : '' },
    { label: 'Rows with errors', value: errors.length, tone: errors.length > 0 ? 'text-rose-600' : '' },
    { label: 'Rows in file', value: rows.length, tone: '' },
  ]

  function toggle(rowNumber: number, checked: boolean) {
    setIncluded((current) => {
      const next = new Set(current)
      if (checked) next.add(rowNumber)
      else next.delete(rowNumber)
      return next
    })
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:gap-6">
      <div className="min-w-0">
        <h2 className="font-display text-xl font-bold sm:text-2xl">Review your file</h2>
        <p className="mt-3 inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-white px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
          <FileSpreadsheet aria-hidden className="size-3.5 shrink-0" />
          <span className="min-w-0 truncate">{fileName}</span>
        </p>
        {parsed.notices.map((notice) => (
          <p key={notice} className="mt-2 text-sm text-muted-foreground">
            {notice}
          </p>
        ))}
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className={cn(card, 'min-w-0 px-3 py-4 text-center sm:px-4')}>
            <dd className={cn('font-display text-3xl font-bold tabular-nums', stat.tone)}>{stat.value}</dd>
            <dt className="mt-1 text-sm text-muted-foreground">{stat.label}</dt>
          </div>
        ))}
      </dl>

      <p className="text-sm leading-6 text-muted-foreground">
        Rows with errors are left out so the rest can be imported, and you can download them to fix afterwards. A possible duplicate shares a name and surname with someone already in your zone or
        earlier in this file: tick “Import anyway” only if they are a different person. A “Yes” in the file is your zone’s payment report only; every imported participant remains unpaid until the Super Admin verifies submitted payment evidence.
      </p>

      <section className="min-w-0">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <h3 className="font-display text-base font-bold">Preview</h3>
          <label className="flex min-h-9 items-center gap-2 text-sm font-medium">
            <input type="checkbox" checked={onlyAttention} onChange={(event) => setOnlyAttention(event.target.checked)} className="size-4 accent-primary" />
            Only show rows that need attention
          </label>
        </div>

        <div className={cn(card, 'min-w-0 overflow-hidden rounded-2xl')}>
          {/* Phones and tablets: one card per row */}
          <ul className="grid max-h-[70dvh] divide-y divide-border overflow-y-auto xl:hidden" aria-label="Uploaded rows">
            {shown.length === 0 ? <li className="px-4 py-10 text-center text-sm text-muted-foreground">Nothing needs attention.</li> : null}
            {shown.map((row) => (
              <li key={row.rowNumber} className="grid gap-3 p-4">
                <div className="min-w-0">
                  <p className="text-xs text-muted-foreground">Row {row.rowNumber}</p>
                  <p className="font-semibold break-words">{rowName(row)}</p>
                </div>

                <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">KingsChat</dt>
                    <dd className="font-medium break-all">{row.data?.kingschat_username ?? (row.cells[4] || '—')}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">Age range</dt>
                    <dd className="font-medium">{row.data?.age_range ?? (row.cells[7] || '—')}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">Email</dt>
                    <dd className="font-medium break-all">{row.data?.email ?? (row.cells[6] || '—')}</dd>
                  </div>
                  <div className="col-span-2 min-w-0">
                    <dt className="text-xs text-muted-foreground">Designation</dt>
                    <dd className="font-medium break-words">{row.data ? `${row.data.title}, ${row.data.designation}` : row.cells[3] || '—'}</dd>
                  </div>
                  <div className="min-w-0">
                    <dt className="text-xs text-muted-foreground">Phone number</dt>
                    <dd className="font-medium">{row.data?.phone ?? (row.cells[5] || '—')}</dd>
                  </div>
                </dl>

                <div className="text-sm">
                  <RowCheck row={row} included={included.has(row.rowNumber)} onToggle={(checked) => toggle(row.rowNumber, checked)} roomy />
                </div>
              </li>
            ))}
          </ul>

          {/* Wide screens: full table */}
          <div className="hidden max-h-[30rem] overflow-auto xl:block" tabIndex={0} role="region" aria-label="Uploaded rows, scroll to see all columns">
            <table className="w-full min-w-[46rem] text-left text-sm">
              <caption className="sr-only">Preview of the uploaded file</caption>
              <thead className="sticky top-0 z-10 bg-secondary text-xs text-muted-foreground">
                <tr>
                  {['Row', 'Name', 'KingsChat', 'Designation', 'Age range', 'Email', 'Phone number', 'Check'].map((heading) => (
                    <th key={heading} scope="col" className="px-4 py-2.5 font-semibold whitespace-nowrap">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {shown.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
                      Nothing needs attention.
                    </td>
                  </tr>
                ) : null}
                {shown.map((row) => (
                  <tr key={row.rowNumber} className="align-top transition-colors hover:bg-muted/30">
                    <td className="px-4 py-3 text-muted-foreground tabular-nums">{row.rowNumber}</td>
                    <td className="px-4 py-3 font-semibold">{rowName(row)}</td>
                    <td className="px-4 py-3 text-muted-foreground">{row.data?.kingschat_username ?? row.cells[4]}</td>
                    <td className="px-4 py-3">{row.data ? `${row.data.title}, ${row.data.designation}` : row.cells[3]}</td>
                    <td className="px-4 py-3 whitespace-nowrap">{row.data?.age_range ?? row.cells[7]}</td>
                    <td className="px-4 py-3">{row.data?.email ?? row.cells[6]}</td>
                    <td className="px-4 py-3">{row.data?.phone ?? row.cells[5]}</td>
                    <td className="px-4 py-3">
                      <RowCheck row={row} included={included.has(row.rowNumber)} onToggle={(checked) => toggle(row.rowNumber, checked)} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {saveError ? (
        <p role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
          The import failed and nothing was saved. Please try again.
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button type="button" className={cn(glassButton, 'max-sm:w-full max-sm:justify-center')} onClick={onBack} disabled={saving}>
          <ArrowLeft aria-hidden className="size-4" />
          Back to columns
        </button>
        <button
          type="button"
          disabled={toImport.length === 0 || saving}
          className={cn(primaryButton, 'max-sm:w-full max-sm:justify-center')}
          onClick={() =>
            onImport({
              rows: toImport.flatMap((row) => (row.data ? [row.data] : [])),
              rowsInFile: rows.length,
              rowsRejected: errors.length,
              rowsSkipped: skipped,
              rejected: errors,
            })
          }
        >
          {saving ? (
            <>
              <LoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
              Importing…
            </>
          ) : (
            <>
              <PartyPopper aria-hidden className="size-4" />
              Upload {toImport.length} delegate{toImport.length === 1 ? '' : 's'}
            </>
          )}
        </button>
      </div>
    </div>
  )
}

// import { AlertTriangle, ArrowLeft, ArrowRight, Check, CheckCircle2, CircleAlert, FileSpreadsheet, Info, LoaderCircle, Users, type LucideIcon } from 'lucide-react'
// import { useState } from 'react'

// import { cn } from '@/lib/utils'
// import { card, glassButton, infoBanner, primaryButton } from './importStyles'
// import type { ImportRow, ParsedFile, PreviewRow } from './validate'

// export interface ImportRequestDetails {
//   rows: ImportRow[]
//   rowsInFile: number
//   rowsRejected: number
//   rowsSkipped: number
//   /** Rows that had errors, so they can be offered for download afterwards */
//   rejected: PreviewRow[]
// }

// interface ReviewStepProps {
//   fileName: string
//   parsed: ParsedFile
//   onBack: () => void
//   onImport: (details: ImportRequestDetails) => void
//   saving: boolean
//   saveError: boolean
// }

// const rowName = (row: PreviewRow) => (row.data ? `${row.data.first_name} ${row.data.surname}` : `${row.cells[0] ?? ''} ${row.cells[1] ?? ''}`.trim() || '(blank)')

// const chip = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset'

// interface RowStatusProps {
//   row: PreviewRow
//   included: boolean
//   onToggle: (checked: boolean) => void
//   /** Bigger tap target for phones */
//   roomy?: boolean
// }

// /** Status for one row: Valid, Error (with reasons), or a duplicate warning with an opt-in. */
// function RowStatus({ row, included, onToggle, roomy = false }: RowStatusProps) {
//   if (!row.data) {
//     return (
//       <div>
//         <span className={cn(chip, 'bg-rose-500/10 text-rose-700 ring-rose-600/20 dark:text-rose-300')}>
//           <CircleAlert aria-hidden className="size-3" />
//           Error
//         </span>
//         <ul className="mt-1.5 list-disc pl-4 text-xs text-rose-700 dark:text-rose-300">
//           {row.errors.map((message) => (
//             <li key={message}>{message}</li>
//           ))}
//         </ul>
//       </div>
//     )
//   }

//   if (row.duplicates.length > 0) {
//     return (
//       <div>
//         <span className={cn(chip, 'bg-amber-500/10 text-amber-800 ring-amber-600/20 dark:text-amber-300')}>
//           <AlertTriangle aria-hidden className="size-3" />
//           Possible duplicate
//         </span>
//         <ul className="mt-1.5 list-disc pl-4 text-xs text-amber-800 dark:text-amber-300">
//           {row.duplicates.map((match) => (
//             <li key={match.description}>{match.description}</li>
//           ))}
//         </ul>
//         <label className={cn('flex items-center gap-2.5 text-xs font-medium text-foreground', roomy ? 'mt-2 min-h-11' : 'mt-1.5')}>
//           <input type="checkbox" className={cn('accent-primary', roomy ? 'size-5' : 'size-4')} checked={included} onChange={(event) => onToggle(event.target.checked)} aria-label={`Import anyway: row ${row.rowNumber}`} />
//           Import anyway
//         </label>
//       </div>
//     )
//   }

//   return (
//     <span className={cn(chip, 'bg-emerald-500/10 text-emerald-700 ring-emerald-600/20 dark:text-emerald-300')}>
//       <Check aria-hidden className="size-3" strokeWidth={3} />
//       Valid
//     </span>
//   )
// }

// function Stat({ icon: Icon, label, value, tone }: { icon: LucideIcon; label: string; value: number; tone: string }) {
//   return (
//     <div className={cn(card, 'flex min-w-0 items-center gap-3 p-4')}>
//       <span aria-hidden className={cn('grid size-10 shrink-0 place-items-center rounded-xl', tone)}>
//         <Icon className="size-5" />
//       </span>
//       <div className="min-w-0">
//         <dt className="truncate text-xs text-muted-foreground">{label}</dt>
//         <dd className="font-display text-2xl font-bold tabular-nums">{value.toLocaleString('en-NG')}</dd>
//       </div>
//     </div>
//   )
// }

// export function ReviewStep({ fileName, parsed, onBack, onImport, saving, saveError }: ReviewStepProps) {
//   const [included, setIncluded] = useState<ReadonlySet<number>>(new Set())
//   const [onlyAttention, setOnlyAttention] = useState(false)

//   const rows = parsed.rows
//   const clean = rows.filter((row) => row.data && row.duplicates.length === 0)
//   const review = rows.filter((row) => row.data && row.duplicates.length > 0)
//   const errors = rows.filter((row) => !row.data)
//   const toImport = [...clean, ...review.filter((row) => included.has(row.rowNumber))]
//   const skipped = review.length - (toImport.length - clean.length)
//   const shown = onlyAttention ? rows.filter((row) => !row.data || row.duplicates.length > 0) : rows

//   function toggle(rowNumber: number, checked: boolean) {
//     setIncluded((current) => {
//       const next = new Set(current)
//       if (checked) next.add(rowNumber)
//       else next.delete(rowNumber)
//       return next
//     })
//   }

//   const status = (row: PreviewRow, roomy = false) => <RowStatus row={row} included={included.has(row.rowNumber)} onToggle={(checked) => toggle(row.rowNumber, checked)} roomy={roomy} />

//   return (
//     <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
//       <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
//         <Stat icon={Users} label="Total Records" value={rows.length} tone="bg-primary/10 text-primary" />
//         <Stat icon={CheckCircle2} label="Valid Records" value={clean.length} tone="bg-emerald-500/10 text-emerald-600" />
//         <Stat icon={CircleAlert} label="Errors" value={errors.length} tone="bg-rose-500/10 text-rose-600" />
//         <Stat icon={AlertTriangle} label="Warnings" value={review.length} tone="bg-orange-500/10 text-orange-500" />
//       </dl>

//       <div className={infoBanner}>
//         <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
//         <div className="min-w-0 space-y-1">
//           <p>Please review the records below. Rows with errors are left out so the rest can be imported, and you can download them to fix afterwards.</p>
//           <p className="text-xs text-muted-foreground">
//             A warning means the name and surname match someone already in your zone or earlier in this file: tick “Import anyway” only if they are a different person. A “Yes” under Reported paid is your
//             zone’s report only; every imported participant stays unpaid until HQ verifies submitted payment evidence.
//           </p>
//           {parsed.notices.map((notice) => (
//             <p key={notice} className="text-xs text-muted-foreground">
//               {notice}
//             </p>
//           ))}
//         </div>
//       </div>

//       <section className="min-w-0">
//         <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
//           <p className="inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-card px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
//             <FileSpreadsheet aria-hidden className="size-3.5 shrink-0" />
//             <span className="min-w-0 truncate">{fileName}</span>
//           </p>
//           <label className="flex min-h-9 items-center gap-2 text-sm font-medium">
//             <input type="checkbox" checked={onlyAttention} onChange={(event) => setOnlyAttention(event.target.checked)} className="size-4 accent-primary" />
//             Only show rows that need attention
//           </label>
//         </div>

//         <div className={cn(card, 'min-w-0 overflow-hidden')}>
//           {/* Phones and tablets: one card per row */}
//           <ul className="grid max-h-[70dvh] divide-y divide-border overflow-y-auto xl:hidden" aria-label="Uploaded rows">
//             {shown.length === 0 ? <li className="px-4 py-10 text-center text-sm text-muted-foreground">Nothing needs attention.</li> : null}
//             {shown.map((row) => (
//               <li key={row.rowNumber} className="grid gap-3 p-4">
//                 <div className="min-w-0">
//                   <p className="text-xs text-muted-foreground">Row {row.rowNumber}</p>
//                   <p className="font-semibold break-words">{rowName(row)}</p>
//                 </div>
//                 <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
//                   <div className="min-w-0">
//                     <dt className="text-xs text-muted-foreground">KingsChat</dt>
//                     <dd className="font-medium break-all">{row.data?.kingschat_username ?? (row.cells[4] || '—')}</dd>
//                   </div>
//                   <div className="min-w-0">
//                     <dt className="text-xs text-muted-foreground">Age range</dt>
//                     <dd className="font-medium">{row.data?.age_range ?? (row.cells[6] || '—')}</dd>
//                   </div>
//                   <div className="col-span-2 min-w-0">
//                     <dt className="text-xs text-muted-foreground">Designation</dt>
//                     <dd className="font-medium break-words">{row.data ? `${row.data.title}, ${row.data.designation}` : row.cells[3] || '—'}</dd>
//                   </div>
//                   <div className="min-w-0">
//                     <dt className="text-xs text-muted-foreground">Reported paid</dt>
//                     <dd className="font-medium">{row.data ? (row.data.payment_status === 'paid' ? 'Yes' : 'No') : row.cells[6] || '—'}</dd>
//                   </div>
//                 </dl>
//                 <div>{status(row, true)}</div>
//               </li>
//             ))}
//           </ul>

//           {/* Wide screens: full table */}
//           <div className="hidden max-h-[30rem] overflow-auto xl:block" tabIndex={0} role="region" aria-label="Uploaded rows, scroll to see all columns">
//             <table className="w-full min-w-[46rem] text-left text-sm">
//               <caption className="sr-only">Preview of the uploaded file</caption>
//               <thead className="sticky top-0 z-10 bg-primary/5 text-xs text-muted-foreground backdrop-blur">
//                 <tr>
//                   {['#', 'Name', 'KingsChat', 'Designation', 'Age Range', 'Reported Paid', 'Status'].map((heading) => (
//                     <th key={heading} scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">
//                       {heading}
//                     </th>
//                   ))}
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-border">
//                 {shown.length === 0 ? (
//                   <tr>
//                     <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
//                       Nothing needs attention.
//                     </td>
//                   </tr>
//                 ) : null}
//                 {shown.map((row) => (
//                   <tr key={row.rowNumber} className="align-top transition-colors hover:bg-muted/30">
//                     <td className="px-4 py-3 text-muted-foreground tabular-nums">{row.rowNumber}</td>
//                     <td className="px-4 py-3 font-semibold">{rowName(row)}</td>
//                     <td className="px-4 py-3 text-muted-foreground">{row.data?.kingschat_username ?? row.cells[4]}</td>
//                     <td className="px-4 py-3">{row.data ? `${row.data.title}, ${row.data.designation}` : row.cells[3]}</td>
//                     <td className="px-4 py-3 whitespace-nowrap">{row.data?.age_range ?? row.cells[6]}</td>
//                     <td className="px-4 py-3">{row.data?.phone ?? row.cells[5]}</td>
//                     <td className="px-4 py-3">{status(row)}</td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         </div>
//       </section>

//       {saveError ? (
//         <p role="alert" className="rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
//           The import failed and nothing was saved. Please try again.
//         </p>
//       ) : null}

//       <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
//         <button type="button" className={glassButton} onClick={onBack} disabled={saving}>
//           <ArrowLeft aria-hidden className="size-4" />
//           Back
//         </button>
//         <button
//           type="button"
//           disabled={toImport.length === 0 || saving}
//           className={primaryButton}
//           onClick={() =>
//             onImport({
//               rows: toImport.flatMap((row) => (row.data ? [row.data] : [])),
//               rowsInFile: rows.length,
//               rowsRejected: errors.length,
//               rowsSkipped: skipped,
//               rejected: errors,
//             })
//           }
//         >
//           {saving ? (
//             <>
//               <LoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
//               Importing…
//             </>
//           ) : (
//             <>
//               Submit Upload ({toImport.length})
//               <ArrowRight aria-hidden className="size-4" />
//             </>
//           )}
//         </button>
//       </div>
//     </div>
//   )
// }


// import { AlertTriangle, ArrowLeft, ArrowRight, Check, CheckCircle2, CircleAlert, FileSpreadsheet, Info, LoaderCircle, Users, type LucideIcon } from 'lucide-react'
// import { useState } from 'react'

// import { cn } from '@/lib/utils'
// import { infoBanner } from './infoBanner'
// import { card, glassButton, primaryButton } from './importStyles'
// import type { ImportRow, ParsedFile, PreviewRow } from './validate'

// export interface ImportRequestDetails {
//   rows: ImportRow[]
//   rowsInFile: number
//   rowsRejected: number
//   rowsSkipped: number
//   /** Rows that had errors, so they can be offered for download afterwards */
//   rejected: PreviewRow[]
// }

// interface ReviewStepProps {
//   fileName: string
//   parsed: ParsedFile
//   onBack: () => void
//   onImport: (details: ImportRequestDetails) => void
//   saving: boolean
//   saveError: boolean
// }

// const rowName = (row: PreviewRow) => (row.data ? `${row.data.first_name} ${row.data.surname}` : `${row.cells[0] ?? ''} ${row.cells[1] ?? ''}`.trim() || '(blank)')

// const chip = 'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset'

// interface RowStatusProps {
//   row: PreviewRow
//   included: boolean
//   onToggle: (checked: boolean) => void
//   /** Bigger tap target for phones */
//   roomy?: boolean
// }

// /** Status for one row: Valid, Error (with reasons), or a duplicate warning with an opt-in. */
// function RowStatus({ row, included, onToggle, roomy = false }: RowStatusProps) {
//   if (!row.data) {
//     return (
//       <div>
//         <span className={cn(chip, 'bg-rose-50 text-rose-700 ring-rose-600/20')}>
//           <CircleAlert aria-hidden className="size-3" />
//           Error
//         </span>
//         <ul className="mt-1.5 list-disc pl-4 text-xs text-rose-700">
//           {row.errors.map((message) => (
//             <li key={message}>{message}</li>
//           ))}
//         </ul>
//       </div>
//     )
//   }

//   if (row.duplicates.length > 0) {
//     return (
//       <div>
//         <span className={cn(chip, 'bg-amber-50 text-amber-800 ring-amber-600/20')}>
//           <AlertTriangle aria-hidden className="size-3" />
//           Possible duplicate
//         </span>
//         <ul className="mt-1.5 list-disc pl-4 text-xs text-amber-800">
//           {row.duplicates.map((match) => (
//             <li key={match.description}>{match.description}</li>
//           ))}
//         </ul>
//         <label className={cn('flex items-center gap-2.5 text-xs font-medium text-foreground', roomy ? 'mt-2 min-h-11' : 'mt-1.5')}>
//           <input type="checkbox" className={cn('accent-primary', roomy ? 'size-5' : 'size-4')} checked={included} onChange={(event) => onToggle(event.target.checked)} aria-label={`Import anyway: row ${row.rowNumber}`} />
//           Import anyway
//         </label>
//       </div>
//     )
//   }

//   return (
//     <span className={cn(chip, 'bg-emerald-50 text-emerald-700 ring-emerald-600/20')}>
//       <Check aria-hidden className="size-3" strokeWidth={3} />
//       Valid
//     </span>
//   )
// }

// function Stat({ icon: Icon, label, value, tone }: { icon: LucideIcon; label: string; value: number; tone: string }) {
//   return (
//     <div className={cn(card, 'flex min-w-0 items-center gap-3 p-4')}>
//       <span aria-hidden className={cn('grid size-10 shrink-0 place-items-center rounded-xl', tone)}>
//         <Icon className="size-5" />
//       </span>
//       <div className="min-w-0">
//         <dt className="truncate text-xs text-muted-foreground">{label}</dt>
//         <dd className="font-display text-2xl font-bold tabular-nums">{value.toLocaleString('en-NG')}</dd>
//       </div>
//     </div>
//   )
// }

// export function ReviewStep({ fileName, parsed, onBack, onImport, saving, saveError }: ReviewStepProps) {
//   const [included, setIncluded] = useState<ReadonlySet<number>>(new Set())
//   const [onlyAttention, setOnlyAttention] = useState(false)

//   const rows = parsed.rows
//   const clean = rows.filter((row) => row.data && row.duplicates.length === 0)
//   const review = rows.filter((row) => row.data && row.duplicates.length > 0)
//   const errors = rows.filter((row) => !row.data)
//   const toImport = [...clean, ...review.filter((row) => included.has(row.rowNumber))]
//   const skipped = review.length - (toImport.length - clean.length)
//   const shown = onlyAttention ? rows.filter((row) => !row.data || row.duplicates.length > 0) : rows

//   function toggle(rowNumber: number, checked: boolean) {
//     setIncluded((current) => {
//       const next = new Set(current)
//       if (checked) next.add(rowNumber)
//       else next.delete(rowNumber)
//       return next
//     })
//   }

//   const status = (row: PreviewRow, roomy = false) => <RowStatus row={row} included={included.has(row.rowNumber)} onToggle={(checked) => toggle(row.rowNumber, checked)} roomy={roomy} />

//   return (
//     <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
//       <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
//         <Stat icon={Users} label="Total Records" value={rows.length} tone="bg-primary/10 text-primary" />
//         <Stat icon={CheckCircle2} label="Valid Records" value={clean.length} tone="bg-emerald-500/10 text-emerald-600" />
//         <Stat icon={CircleAlert} label="Errors" value={errors.length} tone="bg-rose-500/10 text-rose-600" />
//         <Stat icon={AlertTriangle} label="Warnings" value={review.length} tone="bg-orange-500/10 text-orange-500" />
//       </dl>

//       <div className={infoBanner}>
//         <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
//         <div className="min-w-0 space-y-1">
//           <p>Please review the records below. Rows with errors are left out so the rest can be imported, and you can download them to fix afterwards.</p>
//           <p className="text-xs text-muted-foreground">
//             A warning means the name and surname match someone already in your zone or earlier in this file: tick “Import anyway” only if they are a different person. A “Yes” under Reported paid is your
//             zone’s report only; every imported participant stays unpaid until HQ verifies submitted payment evidence.
//           </p>
//           {parsed.notices.map((notice) => (
//             <p key={notice} className="text-xs text-muted-foreground">
//               {notice}
//             </p>
//           ))}
//         </div>
//       </div>

//       <section className="min-w-0">
//         <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
//           <p className="inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-white px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
//             <FileSpreadsheet aria-hidden className="size-3.5 shrink-0" />
//             <span className="min-w-0 truncate">{fileName}</span>
//           </p>
//           <label className="flex min-h-9 items-center gap-2 text-sm font-medium">
//             <input type="checkbox" checked={onlyAttention} onChange={(event) => setOnlyAttention(event.target.checked)} className="size-4 accent-primary" />
//             Only show rows that need attention
//           </label>
//         </div>

//         <div className={cn(card, 'min-w-0 overflow-hidden')}>
//           {/* Phones and tablets: one card per row */}
//           <ul className="grid max-h-[70dvh] divide-y divide-border overflow-y-auto xl:hidden" aria-label="Uploaded rows">
//             {shown.length === 0 ? <li className="px-4 py-10 text-center text-sm text-muted-foreground">Nothing needs attention.</li> : null}
//             {shown.map((row) => (
//               <li key={row.rowNumber} className="grid gap-3 p-4">
//                 <div className="min-w-0">
//                   <p className="text-xs text-muted-foreground">Row {row.rowNumber}</p>
//                   <p className="font-semibold break-words">{rowName(row)}</p>
//                 </div>
//                 <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
//                   <div className="min-w-0">
//                     <dt className="text-xs text-muted-foreground">KingsChat</dt>
//                     <dd className="font-medium break-all">{row.data?.kingschat_username ?? (row.cells[4] || '—')}</dd>
//                   </div>
//                   <div className="min-w-0">
//                     <dt className="text-xs text-muted-foreground">Age range</dt>
//                     <dd className="font-medium">{row.data?.age_range ?? (row.cells[6] || '—')}</dd>
//                   </div>
//                   <div className="col-span-2 min-w-0">
//                     <dt className="text-xs text-muted-foreground">Designation</dt>
//                     <dd className="font-medium break-words">{row.data ? `${row.data.title}, ${row.data.designation}` : row.cells[3] || '—'}</dd>
//                   </div>
//                   <div className="min-w-0">
//                     <dt className="text-xs text-muted-foreground">Reported paid</dt>
//                     <dd className="font-medium">{row.data ? (row.data.payment_status === 'paid' ? 'Yes' : 'No') : row.cells[6] || '—'}</dd>
//                   </div>
//                 </dl>
//                 <div>{status(row, true)}</div>
//               </li>
//             ))}
//           </ul>

//           {/* Wide screens: full table */}
//           <div className="hidden max-h-[30rem] overflow-auto xl:block" tabIndex={0} role="region" aria-label="Uploaded rows, scroll to see all columns">
//             <table className="w-full min-w-[46rem] text-left text-sm">
//               <caption className="sr-only">Preview of the uploaded file</caption>
//               <thead className="sticky top-0 z-10 bg-secondary text-xs text-muted-foreground">
//                 <tr>
//                   {['#', 'Name', 'KingsChat', 'Designation', 'Age Range', 'Reported Paid', 'Status'].map((heading) => (
//                     <th key={heading} scope="col" className="px-4 py-3 font-semibold whitespace-nowrap">
//                       {heading}
//                     </th>
//                   ))}
//                 </tr>
//               </thead>
//               <tbody className="divide-y divide-border">
//                 {shown.length === 0 ? (
//                   <tr>
//                     <td colSpan={7} className="px-4 py-10 text-center text-muted-foreground">
//                       Nothing needs attention.
//                     </td>
//                   </tr>
//                 ) : null}
//                 {shown.map((row) => (
//                   <tr key={row.rowNumber} className="align-top transition-colors hover:bg-muted/30">
//                     <td className="px-4 py-3 text-muted-foreground tabular-nums">{row.rowNumber}</td>
//                     <td className="px-4 py-3 font-semibold">{rowName(row)}</td>
//                     <td className="px-4 py-3 text-muted-foreground">{row.data?.kingschat_username ?? row.cells[4]}</td>
//                     <td className="px-4 py-3">{row.data ? `${row.data.title}, ${row.data.designation}` : row.cells[3]}</td>
//                     <td className="px-4 py-3 whitespace-nowrap">{row.data?.age_range ?? row.cells[6]}</td>
//                     <td className="px-4 py-3">{row.data?.phone ?? row.cells[5]}</td>
//                     <td className="px-4 py-3">{status(row)}</td>
//                   </tr>
//                 ))}
//               </tbody>
//             </table>
//           </div>
//         </div>
//       </section>

//       {saveError ? (
//         <p role="alert" className="rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
//           The import failed and nothing was saved. Please try again.
//         </p>
//       ) : null}

//       <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
//         <button type="button" className={glassButton} onClick={onBack} disabled={saving}>
//           <ArrowLeft aria-hidden className="size-4" />
//           Back
//         </button>
//         <button
//           type="button"
//           disabled={toImport.length === 0 || saving}
//           className={primaryButton}
//           onClick={() =>
//             onImport({
//               rows: toImport.flatMap((row) => (row.data ? [row.data] : [])),
//               rowsInFile: rows.length,
//               rowsRejected: errors.length,
//               rowsSkipped: skipped,
//               rejected: errors,
//             })
//           }
//         >
//           {saving ? (
//             <>
//               <LoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
//               Importing…
//             </>
//           ) : (
//             <>
//               Submit Upload ({toImport.length})
//               <ArrowRight aria-hidden className="size-4" />
//             </>
//           )}
//         </button>
//       </div>
//     </div>
//   )
// }