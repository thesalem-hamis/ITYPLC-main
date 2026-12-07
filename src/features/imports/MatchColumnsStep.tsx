import { ArrowLeft, Check, ChevronDown, FileSpreadsheet, LoaderCircle, TriangleAlert } from 'lucide-react'

import { cn } from '@/lib/utils'
import { card, glassButton, primaryButton } from './importStyles'
import { FIELDS, mappingComplete, sampleValue, type Mapping, type TemplateHeader } from './mapping'

interface MatchColumnsStepProps {
  fileName: string
  /** Display names for the file's columns, in order */
  labels: string[]
  /** The file's rows, without the heading row */
  rows: string[][]
  mapping: Mapping
  onChange: (header: TemplateHeader, column: number | null) => void
  onBack: () => void
  onContinue: () => void
  /** True while the duplicate check runs */
  checking: boolean
  error: string | null
}

export function MatchColumnsStep({ fileName, labels, rows, mapping, onChange, onBack, onContinue, checking, error }: MatchColumnsStepProps) {
  const complete = mappingComplete(mapping)
  const usage = new Map<number, number>()
  for (const field of FIELDS) {
    const column = mapping[field.header]
    if (column !== null) usage.set(column, (usage.get(column) ?? 0) + 1)
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:gap-6">
      <div className="min-w-0">
        <h2 className="font-display text-xl font-bold sm:text-2xl">Match your columns</h2>
        <p className="mt-1 text-sm text-muted-foreground">We matched your columns automatically. Check each one, and fix any that are wrong.</p>
        <p className="mt-3 inline-flex max-w-full items-center gap-2 rounded-full border border-border bg-white px-3.5 py-1.5 text-xs font-medium text-muted-foreground">
          <FileSpreadsheet aria-hidden className="size-3.5 shrink-0" />
          <span className="min-w-0 truncate">{fileName}</span>
          <span aria-hidden>·</span>
          <span className="shrink-0">
            {rows.length} {rows.length === 1 ? 'row' : 'rows'}
          </span>
        </p>
      </div>

      <div className={cn(card, 'min-w-0 divide-y divide-border overflow-hidden')}>
        {FIELDS.map((field) => {
          const column = mapping[field.header]
          const missing = column === null
          const shared = column !== null && (usage.get(column) ?? 0) > 1
          const sample = column === null ? '' : sampleValue(rows, column)

          return (
            // Stacked until lg, so the sample text never gets squeezed on tablets
            <div key={field.header} className="grid gap-2.5 p-4 lg:grid-cols-[13rem_minmax(0,17rem)_minmax(0,1fr)] lg:items-center lg:gap-5 lg:px-6">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-sm font-semibold">
                  {field.label}
                  {missing ? null : <Check aria-hidden className="size-3.5 text-emerald-600" strokeWidth={2.5} />}
                </p>
                <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{field.hint}</p>
              </div>

              <div className="relative min-w-0 sm:max-w-md lg:max-w-none">
                <select
                  aria-label={`File column for ${field.label}`}
                  value={column === null ? '' : String(column)}
                  onChange={(event) => onChange(field.header, event.target.value === '' ? null : Number(event.target.value))}
                  className={cn(
                    'h-11 w-full appearance-none rounded-full border bg-white pr-10 pl-4 text-base transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-sm',
                    missing ? 'border-amber-400 ring-2 ring-amber-200/60' : 'border-border',
                  )}
                >
                  <option value="">Not in my file</option>
                  {labels.map((label, i) => (
                    <option key={i} value={i}>
                      {label}
                    </option>
                  ))}
                </select>
                <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted-foreground" />
              </div>

              <div className="min-w-0 text-sm">
                {missing ? (
                  <p className="font-medium text-amber-700">Choose a column</p>
                ) : shared ? (
                  <p className="font-medium text-amber-700">This column is used for more than one field</p>
                ) : sample ? (
                  <p className="truncate text-muted-foreground">e.g. {sample}</p>
                ) : (
                  <p className="text-muted-foreground">Empty in your first rows</p>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {error ? (
        <p role="alert" className="flex items-start gap-2.5 rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
          <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
          {error}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
        <button type="button" className={cn(glassButton, 'max-sm:w-full max-sm:justify-center')} onClick={onBack} disabled={checking}>
          <ArrowLeft aria-hidden className="size-4" />
          Choose another file
        </button>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          {complete ? null : <p className="text-sm text-muted-foreground max-sm:text-center">Match every field to continue.</p>}
          <button type="button" className={cn(primaryButton, 'max-sm:w-full max-sm:justify-center')} disabled={!complete || checking} onClick={onContinue}>
            {checking ? (
              <>
                <LoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
                Checking for duplicates…
              </>
            ) : (
              'Continue'
            )}
          </button>
        </div>
      </div>
    </div>
  )
}

// import { AlertCircle, ArrowLeft, Check, ChevronDown, FileSpreadsheet, Info, LoaderCircle, TriangleAlert } from 'lucide-react'

// import { cn } from '@/lib/utils'
// import { card, glassButton, infoBanner, primaryButton } from './importStyles'
// import { FIELDS, mappingComplete, sampleValue, type Mapping, type TemplateHeader } from './mapping'

// interface MatchColumnsStepProps {
//   fileName: string
//   /** Display names for the file's columns, in order */
//   labels: string[]
//   /** The file's rows, without the heading row */
//   rows: string[][]
//   mapping: Mapping
//   onChange: (header: TemplateHeader, column: number | null) => void
//   onBack: () => void
//   onContinue: () => void
//   /** True while the duplicate check runs */
//   checking: boolean
//   error: string | null
// }

// export function MatchColumnsStep({ fileName, labels, rows, mapping, onChange, onBack, onContinue, checking, error }: MatchColumnsStepProps) {
//   const complete = mappingComplete(mapping)
//   const usage = new Map<number, number>()
//   for (const field of FIELDS) {
//     const column = mapping[field.header]
//     if (column !== null) usage.set(column, (usage.get(column) ?? 0) + 1)
//   }

//   return (
//     <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
//       <p className={infoBanner}>
//         <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
//         <span className="min-w-0">
//           We detected {labels.length} column{labels.length === 1 ? '' : 's'} in your file. Please match them with the correct fields below.
//           <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
//             <FileSpreadsheet aria-hidden className="size-3.5 shrink-0" />
//             <span className="truncate">{fileName}</span>
//             <span aria-hidden>·</span>
//             <span className="shrink-0">
//               {rows.length} {rows.length === 1 ? 'row' : 'rows'}
//             </span>
//           </span>
//         </span>
//       </p>

//       <div className={cn(card, 'min-w-0 overflow-hidden')}>
//         <div className="hidden bg-primary/5 px-6 py-3 text-xs font-semibold text-muted-foreground lg:grid lg:grid-cols-[minmax(0,13rem)_minmax(0,17rem)_minmax(0,1fr)] lg:gap-5">
//           <span>Required Field</span>
//           <span>Your File Column</span>
//           <span>Sample Data</span>
//         </div>

//         <div className="divide-y divide-border">
//           {FIELDS.map((field) => {
//             const column = mapping[field.header]
//             const missing = column === null
//             const shared = column !== null && (usage.get(column) ?? 0) > 1
//             const sample = column === null ? '' : sampleValue(rows, column)

//             return (
//               <div key={field.header} className="grid gap-2.5 p-4 lg:grid-cols-[minmax(0,13rem)_minmax(0,17rem)_minmax(0,1fr)] lg:items-center lg:gap-5 lg:px-6">
//                 <div className="flex min-w-0 items-start gap-2.5">
//                   <span aria-hidden className="mt-0.5 shrink-0">
//                     {missing || shared ? <AlertCircle className="size-4 text-amber-500" /> : <Check className="size-4 text-emerald-600" strokeWidth={3} />}
//                   </span>
//                   <div className="min-w-0">
//                     <p className="text-sm font-semibold">{field.label}</p>
//                     <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{field.hint}</p>
//                   </div>
//                 </div>

//                 <div className="relative min-w-0 sm:max-w-md lg:max-w-none">
//                   <select
//                     aria-label={`File column for ${field.label}`}
//                     value={column === null ? '' : String(column)}
//                     onChange={(event) => onChange(field.header, event.target.value === '' ? null : Number(event.target.value))}
//                     className={cn(
//                       'h-11 w-full appearance-none rounded-xl border bg-background pr-10 pl-4 text-base transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-sm',
//                       missing ? 'border-amber-400 ring-2 ring-amber-200/60' : 'border-border',
//                     )}
//                   >
//                     <option value="">Not in my file</option>
//                     {labels.map((label, i) => (
//                       <option key={i} value={i}>
//                         {label}
//                       </option>
//                     ))}
//                   </select>
//                   <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted-foreground" />
//                 </div>

//                 <div className="min-w-0 text-sm">
//                   {missing ? (
//                     <p className="font-medium text-amber-700 dark:text-amber-400">Choose a column</p>
//                   ) : shared ? (
//                     <p className="font-medium text-amber-700 dark:text-amber-400">This column is used for more than one field</p>
//                   ) : sample ? (
//                     <p className="truncate text-muted-foreground">{sample}</p>
//                   ) : (
//                     <p className="text-muted-foreground">Empty in your first rows</p>
//                   )}
//                 </div>
//               </div>
//             )
//           })}
//         </div>
//       </div>

//       {error ? (
//         <p role="alert" className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
//           <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
//           {error}
//         </p>
//       ) : null}

//       <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
//         <button type="button" className={glassButton} onClick={onBack} disabled={checking}>
//           <ArrowLeft aria-hidden className="size-4" />
//           Back
//         </button>
//         <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
//           {complete ? null : <p className="text-sm text-muted-foreground max-sm:text-center">Match every field to continue.</p>}
//           <button type="button" className={primaryButton} disabled={!complete || checking} onClick={onContinue}>
//             {checking ? (
//               <>
//                 <LoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
//                 Checking for duplicates…
//               </>
//             ) : (
//               'Continue →'
//             )}
//           </button>
//         </div>
//       </div>
//     </div>
//   )
// }


// import { AlertCircle, ArrowLeft, Check, ChevronDown, FileSpreadsheet, Info, LoaderCircle, TriangleAlert } from 'lucide-react'

// import { cn } from '@/lib/utils'
// import { infoBanner } from './infoBanner'
// import { card, glassButton, primaryButton } from './importStyles'
// import { FIELDS, mappingComplete, sampleValue, type Mapping, type TemplateHeader } from './mapping'

// interface MatchColumnsStepProps {
//   fileName: string
//   /** Display names for the file's columns, in order */
//   labels: string[]
//   /** The file's rows, without the heading row */
//   rows: string[][]
//   mapping: Mapping
//   onChange: (header: TemplateHeader, column: number | null) => void
//   onBack: () => void
//   onContinue: () => void
//   /** True while the duplicate check runs */
//   checking: boolean
//   error: string | null
// }

// export function MatchColumnsStep({ fileName, labels, rows, mapping, onChange, onBack, onContinue, checking, error }: MatchColumnsStepProps) {
//   const complete = mappingComplete(mapping)
//   const usage = new Map<number, number>()
//   for (const field of FIELDS) {
//     const column = mapping[field.header]
//     if (column !== null) usage.set(column, (usage.get(column) ?? 0) + 1)
//   }

//   return (
//     <div className="grid grid-cols-[minmax(0,1fr)] gap-5">
//       <p className={infoBanner}>
//         <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
//         <span className="min-w-0">
//           We detected {labels.length} column{labels.length === 1 ? '' : 's'} in your file. Please match them with the correct fields below.
//           <span className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
//             <FileSpreadsheet aria-hidden className="size-3.5 shrink-0" />
//             <span className="truncate">{fileName}</span>
//             <span aria-hidden>·</span>
//             <span className="shrink-0">
//               {rows.length} {rows.length === 1 ? 'row' : 'rows'}
//             </span>
//           </span>
//         </span>
//       </p>

//       <div className={cn(card, 'min-w-0 overflow-hidden')}>
//         <div className="hidden bg-secondary px-6 py-3 text-xs font-semibold text-muted-foreground lg:grid lg:grid-cols-[minmax(0,13rem)_minmax(0,17rem)_minmax(0,1fr)] lg:gap-5">
//           <span>Required Field</span>
//           <span>Your File Column</span>
//           <span>Sample Data</span>
//         </div>

//         <div className="divide-y divide-border">
//           {FIELDS.map((field) => {
//             const column = mapping[field.header]
//             const missing = column === null
//             const shared = column !== null && (usage.get(column) ?? 0) > 1
//             const sample = column === null ? '' : sampleValue(rows, column)

//             return (
//               <div key={field.header} className="grid gap-2.5 p-4 lg:grid-cols-[minmax(0,13rem)_minmax(0,17rem)_minmax(0,1fr)] lg:items-center lg:gap-5 lg:px-6">
//                 <div className="flex min-w-0 items-start gap-2.5">
//                   <span aria-hidden className="mt-0.5 shrink-0">
//                     {missing || shared ? <AlertCircle className="size-4 text-amber-500" /> : <Check className="size-4 text-emerald-600" strokeWidth={3} />}
//                   </span>
//                   <div className="min-w-0">
//                     <p className="text-sm font-semibold">{field.label}</p>
//                     <p className="mt-0.5 text-xs leading-snug text-muted-foreground">{field.hint}</p>
//                   </div>
//                 </div>

//                 <div className="relative min-w-0 sm:max-w-md lg:max-w-none">
//                   <select
//                     aria-label={`File column for ${field.label}`}
//                     value={column === null ? '' : String(column)}
//                     onChange={(event) => onChange(field.header, event.target.value === '' ? null : Number(event.target.value))}
//                     className={cn(
//                       'h-11 w-full appearance-none rounded-full border bg-white pr-10 pl-4 text-base transition-colors hover:border-primary/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:text-sm',
//                       missing ? 'border-amber-400 ring-2 ring-amber-200/60' : 'border-border',
//                     )}
//                   >
//                     <option value="">Not in my file</option>
//                     {labels.map((label, i) => (
//                       <option key={i} value={i}>
//                         {label}
//                       </option>
//                     ))}
//                   </select>
//                   <ChevronDown aria-hidden className="pointer-events-none absolute top-1/2 right-4 size-4 -translate-y-1/2 text-muted-foreground" />
//                 </div>

//                 <div className="min-w-0 text-sm">
//                   {missing ? (
//                     <p className="font-medium text-amber-700 dark:text-amber-400">Choose a column</p>
//                   ) : shared ? (
//                     <p className="font-medium text-amber-700 dark:text-amber-400">This column is used for more than one field</p>
//                   ) : sample ? (
//                     <p className="truncate text-muted-foreground">{sample}</p>
//                   ) : (
//                     <p className="text-muted-foreground">Empty in your first rows</p>
//                   )}
//                 </div>
//               </div>
//             )
//           })}
//         </div>
//       </div>

//       {error ? (
//         <p role="alert" className="flex items-start gap-2.5 rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
//           <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
//           {error}
//         </p>
//       ) : null}

//       <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
//         <button type="button" className={glassButton} onClick={onBack} disabled={checking}>
//           <ArrowLeft aria-hidden className="size-4" />
//           Back
//         </button>
//         <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
//           {complete ? null : <p className="text-sm text-muted-foreground max-sm:text-center">Match every field to continue.</p>}
//           <button type="button" className={primaryButton} disabled={!complete || checking} onClick={onContinue}>
//             {checking ? (
//               <>
//                 <LoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
//                 Checking for duplicates…
//               </>
//             ) : (
//               'Continue →'
//             )}
//           </button>
//         </div>
//       </div>
//     </div>
//   )
// }