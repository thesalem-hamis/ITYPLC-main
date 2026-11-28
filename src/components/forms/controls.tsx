import type { ComponentProps } from 'react'
import { cn } from '@/lib/utils'

// text-base (16px) stops iOS Safari zooming into fields on focus.
const controlStyles =
  'w-full rounded-2xl border border-input bg-white/70 px-4 py-3 text-base backdrop-blur-sm placeholder:text-muted-foreground/70 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring disabled:opacity-60 aria-[invalid=true]:border-destructive'

export function Input({ className, ...props }: ComponentProps<'input'>) {
  return <input className={cn(controlStyles, className)} {...props} />
}

export function Select({ className, ...props }: ComponentProps<'select'>) {
  return <select className={cn(controlStyles, className)} {...props} />
}
