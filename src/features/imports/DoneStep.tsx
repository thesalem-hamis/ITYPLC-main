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