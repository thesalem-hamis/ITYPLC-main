import { Check } from 'lucide-react'

const STEPS = ['Select Participants', 'Review Summary', 'Submit Payment', 'Track Verification'] as const

/** `current` is 1-based. Steps before it render as completed. */
export function PaymentStepper({ current }: { current: 1 | 2 | 3 | 4 }) {
  return (
    <nav aria-label="Payment progress">
      <ol className="flex items-center gap-2 sm:gap-3">
        {STEPS.map((label, index) => {
          const step = index + 1
          const done = step < current
          const active = step === current
          return (
            <li key={label} className="flex min-w-0 flex-1 items-center gap-2 last:flex-none sm:gap-3" aria-current={active ? 'step' : undefined}>
              <span
                className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold transition-colors ${
                  active ? 'bg-primary text-primary-foreground' : done ? 'bg-primary/15 text-primary' : 'border border-border bg-background text-muted-foreground'
                }`}
              >
                {done ? <Check aria-hidden className="size-3.5" /> : step}
              </span>
              <span className={`truncate text-xs font-semibold sm:text-sm ${active ? 'text-foreground' : 'hidden text-muted-foreground sm:inline'}`}>{label}</span>
              {step < STEPS.length ? <span aria-hidden className={`h-px min-w-4 flex-1 ${done ? 'bg-primary/40' : 'bg-border'}`} /> : null}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
