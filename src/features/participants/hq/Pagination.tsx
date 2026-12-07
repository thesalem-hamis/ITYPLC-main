import { ChevronLeft, ChevronRight } from 'lucide-react'

import { cn } from '@/lib/utils'
import { PAGE_SIZES } from './filterState'

const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

function pageWindow(current: number, total: number): (number | 'gap')[] {
  if (total <= 6) return Array.from({ length: total }, (_, i) => i + 1)
  const wanted = new Set([1, total, current - 1, current, current + 1])
  const sorted = [...wanted].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b)
  const out: (number | 'gap')[] = []
  sorted.forEach((page, i) => {
    if (i > 0 && page - sorted[i - 1] > 1) out.push('gap')
    out.push(page)
  })
  return out
}

interface Props {
  /** Zero-based */
  page: number
  pageSize: number
  total: number
  onPage: (page: number) => void
  onPageSize: (size: number) => void
}

export function Pagination({ page, pageSize, total, onPage, onPageSize }: Props) {
  const pageCount = Math.max(Math.ceil(total / pageSize), 1)
  const first = total === 0 ? 0 : page * pageSize + 1
  const last = Math.min((page + 1) * pageSize, total)
  const button = 'grid size-9 place-items-center rounded-full border border-border bg-white text-sm font-semibold transition-colors hover:bg-muted/40 disabled:opacity-40'

  return (
    <div className="flex flex-col gap-3 border-t border-border px-4 py-3.5 text-sm sm:px-5 lg:flex-row lg:items-center lg:justify-between">
      <p role="status" className="text-muted-foreground">
        Showing {first.toLocaleString()}–{last.toLocaleString()} of {total.toLocaleString()} delegates
      </p>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2.5">
        <nav aria-label="Delegate pages" className="flex items-center gap-1.5">
          <button type="button" aria-label="Previous page" disabled={page === 0} onClick={() => onPage(page - 1)} className={cn(button, focusRing)}>
            <ChevronLeft aria-hidden className="size-4" />
          </button>
          {pageWindow(page + 1, pageCount).map((item, index) =>
            item === 'gap' ? (
              <span key={`gap-${index}`} aria-hidden className="px-1 text-muted-foreground">
                …
              </span>
            ) : (
              <button
                key={item}
                type="button"
                aria-label={`Page ${item}`}
                aria-current={item === page + 1 ? 'page' : undefined}
                onClick={() => onPage(item - 1)}
                className={cn(button, focusRing, item === page + 1 && 'border-primary bg-primary text-primary-foreground hover:bg-primary')}
              >
                {item}
              </button>
            ),
          )}
          <button type="button" aria-label="Next page" disabled={page + 1 >= pageCount} onClick={() => onPage(page + 1)} className={cn(button, focusRing)}>
            <ChevronRight aria-hidden className="size-4" />
          </button>
        </nav>
        <label className="flex items-center gap-2 text-muted-foreground">
          Page size:
          <select value={pageSize} onChange={(event) => onPageSize(Number(event.target.value))} className={cn('h-9 rounded-full border border-border bg-white px-3 text-sm text-foreground', focusRing)}>
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  )
}
