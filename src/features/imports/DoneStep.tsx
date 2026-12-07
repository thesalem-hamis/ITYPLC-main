import { Check, Download, Users } from 'lucide-react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/router/paths'
import { cn } from '@/lib/utils'
import { downloadTextFile, rejectedRowsCsv } from './files'
import { card, glassButton, primaryButton } from './importStyles'
import type { PreviewRow } from './validate'

interface DoneStepProps {
  imported: number
  skipped: number
  rejected: PreviewRow[]
  onReset: () => void
}

const fullOnPhone = 'max-sm:w-full max-sm:justify-center'

export function DoneStep({ imported, skipped, rejected, onReset }: DoneStepProps) {
  const notes = [
    skipped > 0 ? `${skipped} possible duplicate${skipped === 1 ? ' was' : 's were'} left out after review` : null,
    rejected.length > 0 ? `${rejected.length} row${rejected.length === 1 ? ' had an error and was' : 's had errors and were'} not imported` : null,
  ].filter((note): note is string => note !== null)

  return (
    <section className={cn(card, 'grid min-w-0 justify-items-center gap-5 px-4 py-10 text-center sm:px-6 sm:py-14')}>
      <span className="grid size-16 place-items-center rounded-full bg-emerald-50 text-emerald-600 ring-8 ring-emerald-50/60">
        <Check aria-hidden className="size-7" strokeWidth={2.5} />
      </span>

      <div>
        <h2 className="font-display text-2xl font-bold">Import complete</h2>
        <p role="status" className="mt-1.5 text-muted-foreground">
          <strong className="font-semibold text-foreground">{imported}</strong> delegate{imported === 1 ? ' was' : 's were'} added to your zone.
        </p>
      </div>

      {notes.length > 0 ? (
        <ul className="grid gap-1.5 text-sm text-muted-foreground">
          {notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}

      <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
        {rejected.length > 0 ? (
          <button type="button" className={cn(glassButton, fullOnPhone)} onClick={() => downloadTextFile('itplc-2027-rows-to-fix.csv', rejectedRowsCsv(rejected))}>
            <Download aria-hidden className="size-4" />
            Download rows to fix
          </button>
        ) : null}
        <Link to={paths.zone.delegates} className={cn(glassButton, fullOnPhone)}>
          <Users aria-hidden className="size-4" />
          View delegates
        </Link>
        <button type="button" className={cn(primaryButton, fullOnPhone)} onClick={onReset}>
          Upload another file
        </button>
      </div>
    </section>
  )
}

// import { Check, CheckCircle2, Download } from 'lucide-react'
// import { Link } from 'react-router-dom'

// import { paths } from '@/app/router/paths'
// import { cn } from '@/lib/utils'
// import { downloadTextFile, rejectedRowsCsv } from './files'
// import { card, glassButton, primaryButton } from './importStyles'
// import type { PreviewRow } from './validate'

// interface DoneStepProps {
//   /** Rows in the uploaded file */
//   total: number
//   imported: number
//   skipped: number
//   rejected: PreviewRow[]
//   onReset: () => void
// }

// // Decorative confetti, positioned around the badge. Purely visual.
// const CONFETTI = [
//   'left-[18%] top-2 size-2 bg-primary',
//   'left-[30%] top-10 size-1.5 bg-orange-400',
//   'right-[28%] top-3 size-2 bg-pink-400',
//   'right-[16%] top-12 size-1.5 bg-emerald-400',
//   'left-[10%] top-16 size-1.5 bg-sky-400',
//   'right-[8%] top-24 size-2 bg-primary/70',
// ]

// function Figure({ label, value, tone }: { label: string; value: number; tone?: string }) {
//   return (
//     <div className="min-w-0 px-4 text-center first:pl-0 last:pr-0 sm:px-8">
//       <dt className="text-xs text-muted-foreground">{label}</dt>
//       <dd className={cn('mt-1 font-display text-2xl font-bold tabular-nums', tone)}>{value.toLocaleString('en-NG')}</dd>
//     </div>
//   )
// }

// export function DoneStep({ total, imported, skipped, rejected, onReset }: DoneStepProps) {
//   return (
//     <section className={cn(card, 'relative grid min-w-0 justify-items-center gap-6 overflow-hidden px-4 py-10 text-center sm:px-6 sm:py-14')}>
//       {CONFETTI.map((position) => (
//         <span key={position} aria-hidden className={cn('absolute rotate-12 rounded-sm', position)} />
//       ))}

//       <span className="relative grid size-20 place-items-center rounded-full bg-emerald-500/10 ring-8 ring-emerald-500/5" aria-hidden>
//         <span className="grid size-14 place-items-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/30">
//           <Check className="size-8" strokeWidth={3} />
//         </span>
//       </span>

//       <div>
//         <h2 className="font-display text-2xl font-bold">Bulk Upload Successful!</h2>
//         <p role="status" className="mt-1.5 text-sm text-muted-foreground">
//           Your delegates have been successfully imported into the system.
//         </p>
//       </div>

//       <dl className="flex max-w-full flex-wrap items-center justify-center divide-x divide-border rounded-2xl border border-border bg-muted/30 px-4 py-4">
//         <Figure label="Total Processed" value={total} />
//         <Figure label="Successfully Imported" value={imported} tone="text-emerald-600" />
//         {skipped > 0 ? <Figure label="Left Out (duplicates)" value={skipped} tone="text-orange-500" /> : null}
//         <Figure label="Errors" value={rejected.length} tone={rejected.length > 0 ? 'text-rose-600' : undefined} />
//       </dl>

//       <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
//         {rejected.length > 0 ? (
//           <button type="button" className={glassButton} onClick={() => downloadTextFile('itplc-2027-rows-to-fix.csv', rejectedRowsCsv(rejected))}>
//             <Download aria-hidden className="size-4" />
//             Download Report
//           </button>
//         ) : null}
//         <button type="button" className={glassButton} onClick={onReset}>
//           Upload Another File
//         </button>
//         <Link to={paths.zone.delegates} className={primaryButton}>
//           Back to Delegates →
//         </Link>
//       </div>

//       <p className="flex items-center gap-2 rounded-xl border border-emerald-600/20 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-800 dark:text-emerald-300">
//         <CheckCircle2 aria-hidden className="size-4 shrink-0" />
//         You can view the imported delegates in the Delegates section.
//       </p>
//     </section>
//   )
// }

// import { Check, CheckCircle2, Download } from 'lucide-react'
// import { Link } from 'react-router-dom'

// import { paths } from '@/app/router/paths'
// import { cn } from '@/lib/utils'
// import { downloadTextFile, rejectedRowsCsv } from './files'
// import { card, glassButton, primaryButton } from './importStyles'
// import type { PreviewRow } from './validate'

// interface DoneStepProps {
//   /** Rows in the uploaded file */
//   total: number
//   imported: number
//   skipped: number
//   rejected: PreviewRow[]
//   onReset: () => void
// }

// // Decorative confetti, positioned around the badge. Purely visual.
// const CONFETTI = [
//   'left-[18%] top-2 size-2 bg-primary',
//   'left-[30%] top-10 size-1.5 bg-orange-400',
//   'right-[28%] top-3 size-2 bg-pink-400',
//   'right-[16%] top-12 size-1.5 bg-emerald-400',
//   'left-[10%] top-16 size-1.5 bg-sky-400',
//   'right-[8%] top-24 size-2 bg-primary/70',
// ]

// function Figure({ label, value, tone }: { label: string; value: number; tone?: string }) {
//   return (
//     <div className="min-w-0 px-4 text-center first:pl-0 last:pr-0 sm:px-8">
//       <dt className="text-xs text-muted-foreground">{label}</dt>
//       <dd className={cn('mt-1 font-display text-2xl font-bold tabular-nums', tone)}>{value.toLocaleString('en-NG')}</dd>
//     </div>
//   )
// }

// export function DoneStep({ total, imported, skipped, rejected, onReset }: DoneStepProps) {
//   return (
//     <section className={cn(card, 'relative grid min-w-0 justify-items-center gap-6 overflow-hidden px-4 py-10 text-center sm:px-6 sm:py-14')}>
//       {CONFETTI.map((position) => (
//         <span key={position} aria-hidden className={cn('absolute rotate-12 rounded-sm', position)} />
//       ))}

//       <span className="relative grid size-20 place-items-center rounded-full bg-emerald-500/10 ring-8 ring-emerald-500/5" aria-hidden>
//         <span className="grid size-14 place-items-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/30">
//           <Check className="size-8" strokeWidth={3} />
//         </span>
//       </span>

//       <div>
//         <h2 className="font-display text-2xl font-bold">Bulk Upload Successful!</h2>
//         <p role="status" className="mt-1.5 text-sm text-muted-foreground">
//           Your delegates have been successfully imported into the system.
//         </p>
//       </div>

//       <dl className="flex max-w-full flex-wrap items-center justify-center divide-x divide-border rounded-2xl border border-border bg-muted/30 px-4 py-4">
//         <Figure label="Total Processed" value={total} />
//         <Figure label="Successfully Imported" value={imported} tone="text-emerald-600" />
//         {skipped > 0 ? <Figure label="Left Out (duplicates)" value={skipped} tone="text-orange-500" /> : null}
//         <Figure label="Errors" value={rejected.length} tone={rejected.length > 0 ? 'text-rose-600' : undefined} />
//       </dl>

//       <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row sm:flex-wrap sm:justify-center">
//         {rejected.length > 0 ? (
//           <button type="button" className={glassButton} onClick={() => downloadTextFile('itplc-2027-rows-to-fix.csv', rejectedRowsCsv(rejected))}>
//             <Download aria-hidden className="size-4" />
//             Download Report
//           </button>
//         ) : null}
//         <button type="button" className={glassButton} onClick={onReset}>
//           Upload Another File
//         </button>
//         <Link to={paths.zone.delegates} className={primaryButton}>
//           Back to Delegates →
//         </Link>
//       </div>

//       <p className="flex items-center gap-2 rounded-2xl border border-emerald-600/20 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
//         <CheckCircle2 aria-hidden className="size-4 shrink-0" />
//         You can view the imported delegates in the Delegates section.
//       </p>
//     </section>
//   )
// }