import { cn } from '@/lib/utils'
import { initials } from './format'

const palette = ['bg-violet-100 text-violet-700', 'bg-emerald-100 text-emerald-700', 'bg-orange-100 text-orange-700', 'bg-sky-100 text-sky-700']

export function DelegateAvatar({ id, first, last, className }: { id: string; first: string; last: string; className?: string }) {
  // Same delegate, same colour
  const index = [...id].reduce((sum, char) => sum + char.charCodeAt(0), 0) % palette.length
  return (
    <span aria-hidden className={cn('grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold', palette[index], className)}>
      {initials(first, last)}
    </span>
  )
}

