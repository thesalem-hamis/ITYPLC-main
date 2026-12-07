import { useEffect, useId, useRef, useState } from 'react'
import { CalendarDays, ChevronDown } from 'lucide-react'

import { cn } from '@/lib/utils'
import { formatRange, lastDays, type DateRange } from './dateRange'

// Local copies so this file works even if zoneStyles.ts is an older version
const ghostButton =
  'inline-flex h-11 items-center justify-center gap-2 rounded-full border border-border bg-card px-5 text-sm font-semibold text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60'
const primaryButton =
  'inline-flex h-11 items-center justify-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60'
const inputClassName =
  'h-11 w-full rounded-xl border border-border bg-background px-3 text-sm text-foreground shadow-sm outline-none transition-all placeholder:text-muted-foreground/65 hover:border-primary/50 focus:border-primary focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60'

const toInput = (d: Date) => {
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${month}-${day}`
}
const fromInput = (value: string) => {
  const [y, m, d] = value.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const PRESETS = [
  { label: 'Last 7 days', range: () => lastDays(7) },
  { label: 'Last 30 days', range: () => lastDays(30) },
  { label: 'Last 90 days', range: () => lastDays(90) },
  { label: 'This year', range: () => ({ from: new Date(new Date().getFullYear(), 0, 1), to: new Date() }) },
]

interface DateRangeMenuProps {
  value: DateRange
  onChange: (range: DateRange) => void
}

/** Date range button + popover (presets and two date inputs). The range drives the performance chart. */
export function DateRangeMenu({ value, onChange }: DateRangeMenuProps) {
  const [open, setOpen] = useState(false)
  const [from, setFrom] = useState(toInput(value.from))
  const [to, setTo] = useState(toInput(value.to))
  const rootRef = useRef<HTMLDivElement>(null)
  const panelId = useId()

  useEffect(() => {
    if (!open) return
    const onPointer = (event: PointerEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    document.addEventListener('pointerdown', onPointer)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onPointer)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const invalid = !from || !to || fromInput(from) > fromInput(to)

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          setFrom(toInput(value.from))
          setTo(toInput(value.to))
          setOpen((v) => !v)
        }}
        className={cn(ghostButton, 'h-11 gap-2.5 px-4 shadow-sm')}
      >
        <CalendarDays size={16} aria-hidden className="text-primary" />
        {formatRange(value)}
        <ChevronDown size={15} aria-hidden className={cn('text-muted-foreground transition-transform', open && 'rotate-180')} />
      </button>

      {open && (
        <div id={panelId} className="absolute right-0 z-30 mt-2 w-[min(92vw,20rem)] rounded-2xl border border-border bg-card p-4 shadow-xl">
          <ul className="grid grid-cols-2 gap-2">
            {PRESETS.map((preset) => (
              <li key={preset.label}>
                <button
                  type="button"
                  className="w-full rounded-xl border border-border px-3 py-2 text-xs font-semibold hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  onClick={() => {
                    onChange(preset.range())
                    setOpen(false)
                  }}
                >
                  {preset.label}
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <label className="grid gap-1 text-xs font-semibold">
              From
              <input type="date" className={cn(inputClassName, 'h-10')} value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
            </label>
            <label className="grid gap-1 text-xs font-semibold">
              To
              <input type="date" className={cn(inputClassName, 'h-10')} value={to} min={from || undefined} max={toInput(new Date())} onChange={(e) => setTo(e.target.value)} />
            </label>
          </div>
          <button
            type="button"
            disabled={invalid}
            className={cn(primaryButton, 'mt-4 h-10 w-full')}
            onClick={() => {
              onChange({ from: fromInput(from), to: fromInput(to) })
              setOpen(false)
            }}
          >
            Apply range
          </button>
        </div>
      )}
    </div>
  )
}