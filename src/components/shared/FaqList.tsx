import { ChevronDown } from 'lucide-react'
import { GlassCard } from './GlassCard'

interface FaqListProps {
  items: readonly { question: string; answer: string }[]
}

// Native <details> keeps keyboard and screen-reader behaviour correct with no extra code.
export function FaqList({ items }: FaqListProps) {
  return (
    <div className="flex max-w-3xl flex-col gap-3">
      {items.map((item) => (
        <GlassCard key={item.question} className="p-0">
          <details className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-3xl px-6 py-5 text-base font-semibold focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
              {item.question}
              <ChevronDown aria-hidden className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
            </summary>
            <p className="px-6 pb-5 text-muted-foreground">{item.answer}</p>
          </details>
        </GlassCard>
      ))}
    </div>
  )
}
