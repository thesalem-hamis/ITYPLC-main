import { Check } from 'lucide-react'

import { PINK } from '@/features/auth/authStyles'
import { cn } from '@/lib/utils'

export type ImportStep = 'upload' | 'match' | 'review' | 'done'

const STEPS: { id: ImportStep; label: string }[] = [
  { id: 'upload', label: 'Upload' },
  { id: 'match', label: 'Match columns' },
  { id: 'review', label: 'Review' },
  { id: 'done', label: 'Done' },
]

/** The four stages of an import, grouped in the centre. Finished stages show a tick; on phones only the current label is shown. */
export function ImportStepper({ step }: { step: ImportStep }) {
  const current = STEPS.findIndex((item) => item.id === step)
  const finished = step === 'done'

  return (
    <ol aria-label="Import progress" className="flex items-center justify-center">
      {STEPS.map((item, i) => {
        const complete = finished || i < current
        const active = !finished && i === current
        const last = i === STEPS.length - 1
        // On phones, show the current label (and "Done" once everything is finished)
        const showLabel = active || (finished && last)

        return (
          <li key={item.id} aria-current={active ? 'step' : undefined} className="flex items-center gap-2 sm:gap-2.5">
            <span
              className={cn(
                'grid size-7 shrink-0 place-items-center rounded-full border text-xs font-semibold transition-all duration-300 sm:size-8',
                !complete && !active && 'border-border bg-white text-muted-foreground',
                active && 'bg-white ring-4',
              )}
              style={
                complete
                  ? { backgroundColor: PINK, borderColor: PINK, color: '#ffffff' }
                  : active
                    ? { borderColor: PINK, color: PINK, ['--tw-ring-color' as string]: `${PINK}1f` }
                    : undefined
              }
            >
              {complete ? <Check aria-hidden className="size-4" strokeWidth={2.5} /> : i + 1}
            </span>

            <span className={cn('text-sm whitespace-nowrap transition-colors', active ? 'font-semibold text-foreground' : 'text-muted-foreground', !showLabel && 'max-sm:sr-only')}>
              {item.label}
            </span>

            {/* Short fixed-length connector keeps the steps close together */}
            {last ? null : (
              <span
                aria-hidden
                className="mx-1.5 h-px w-5 shrink-0 transition-colors duration-300 sm:mx-3 sm:w-10"
                style={{ backgroundColor: complete ? PINK : 'var(--border)' }}
              />
            )}
          </li>
        )
      })}
    </ol>
  )
}

// import { Check } from 'lucide-react'

// import { cn } from '@/lib/utils'

// export type ImportStep = 'upload' | 'match' | 'review' | 'done'

// const STEPS: { id: ImportStep; label: string }[] = [
//   { id: 'upload', label: 'Upload' },
//   { id: 'match', label: 'Match Columns' },
//   { id: 'review', label: 'Review' },
//   { id: 'done', label: 'Complete' },
// ]

// /** The four stages of an import. Finished stages show a tick; on phones only the current label is shown. */
// export function ImportStepper({ step }: { step: ImportStep }) {
//   const current = STEPS.findIndex((item) => item.id === step)
//   const finished = step === 'done'

//   return (
//     <nav aria-label="Import progress">
//       <ol className="flex items-center gap-2 sm:gap-3">
//         {STEPS.map((item, i) => {
//           const complete = finished || i < current
//           const active = !finished && i === current
//           const last = i === STEPS.length - 1
//           const showLabel = active || (finished && last)

//           return (
//             <li key={item.id} aria-current={active ? 'step' : undefined} className={cn('flex items-center gap-2 sm:gap-3', !last && 'flex-1')}>
//               <span
//                 className={cn(
//                   'grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold transition-colors duration-300',
//                   active && 'bg-primary text-primary-foreground ring-4 ring-primary/15',
//                   complete && 'bg-primary text-primary-foreground',
//                   !active && !complete && 'border border-border bg-card text-muted-foreground',
//                 )}
//               >
//                 {complete ? <Check aria-hidden className="size-3.5" strokeWidth={3} /> : i + 1}
//               </span>
//               <span className={cn('text-xs whitespace-nowrap sm:text-sm', active || complete ? 'font-semibold text-foreground' : 'text-muted-foreground', !showLabel && 'max-sm:sr-only')}>
//                 {item.label}
//               </span>
//               {last ? null : <span aria-hidden className={cn('h-px min-w-3 flex-1 transition-colors duration-300', complete ? 'bg-primary/50' : 'bg-border')} />}
//             </li>
//           )
//         })}
//       </ol>
//     </nav>
//   )
// }
