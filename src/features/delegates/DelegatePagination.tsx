import { ChevronLeft, ChevronRight } from 'lucide-react'

import { Button } from '@/components/ui/button'
import { FilterSelect } from './FilterSelect'
import { pageList } from './format'

const sizes = [10, 25, 50].map((n) => ({ value: String(n), label: String(n) }))

interface Props {
  page: number
  pageSize: number
  total: number
  onPage: (page: number) => void
  onPageSize: (size: number) => void
  noun?: string
}

export function DelegatePagination({ page, pageSize, total, onPage, onPageSize, noun = 'delegates' }: Props) {
  const pages = Math.max(Math.ceil(total / pageSize), 1)

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-3 text-sm">
      <p role="status" className="text-muted-foreground">
        {total === 0 ? 0 : page * pageSize + 1}–{Math.min((page + 1) * pageSize, total)} of {total.toLocaleString()} {noun}
      </p>
      <nav aria-label="Pagination" className="flex items-center gap-1">
        <Button variant="outline" size="icon" disabled={page === 0} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <ChevronLeft aria-hidden />
        </Button>
        {pageList(page, pages).map((item, i) =>
          item === 'gap' ? (
            <span key={`gap-${i}`} className="px-1 text-muted-foreground">…</span>
          ) : (
            <Button key={item} variant={item === page ? 'default' : 'outline'} size="icon" onClick={() => onPage(item)} aria-current={item === page ? 'page' : undefined}>
              {item + 1}
            </Button>
          ),
        )}
        <Button variant="outline" size="icon" disabled={page >= pages - 1} onClick={() => onPage(page + 1)} aria-label="Next page">
          <ChevronRight aria-hidden />
        </Button>
      </nav>
      <div className="flex items-center gap-2 text-muted-foreground">
        Rows per page
        <FilterSelect label="Rows per page" value={String(pageSize)} options={sizes} onChange={(value) => onPageSize(Number(value))} />
      </div>
    </div>
  )
}
