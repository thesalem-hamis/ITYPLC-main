import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'
import type { StatusLabel, Tone } from './format'

const tones: Record<Tone, string> = {
  green: 'border-emerald-600/20 bg-emerald-50 text-emerald-700',
  red: 'border-rose-600/20 bg-rose-50 text-rose-700',
  amber: 'border-amber-600/20 bg-amber-50 text-amber-700',
  blue: 'border-sky-600/20 bg-sky-50 text-sky-700',
  grey: 'border-slate-500/15 bg-slate-100 text-slate-600',
}

export function StatusBadge({ label, tone }: StatusLabel) {
  return (
    <Badge variant="outline" className={cn('gap-1.5', tones[tone])}>
      <span aria-hidden className="size-1.5 rounded-full bg-current" />
      {label}
    </Badge>
  )
}