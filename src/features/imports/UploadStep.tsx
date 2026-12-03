import { Download, LoaderCircle, TriangleAlert, Upload } from 'lucide-react'
import { useState, type DragEvent } from 'react'

import { BLUE, PINK } from '@/features/auth/authStyles'
import { cn } from '@/lib/utils'
import { downloadTextFile, templateCsv } from './files'
import { card, glassButton } from './importStyles'
import { TemplatePreview } from './TemplatePreview'
import { MAX_IMPORT_ROWS } from './validate'

interface UploadStepProps {
  onFile: (file: File) => void
  /** True while the chosen file is being read */
  reading: boolean
  error: string | null
}

function SectionHeading({ number, color, title, children }: { number: string; color: string; title: string; children: string }) {
  return (
    <div className="flex items-start gap-3.5">
      <span className="grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold text-white" style={{ backgroundColor: color }}>
        {number}
      </span>
      <div className="min-w-0">
        <h2 className="font-display text-lg font-bold sm:text-xl">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{children}</p>
      </div>
    </div>
  )
}

export function UploadStep({ onFile, reading, error }: UploadStepProps) {
  const [dragging, setDragging] = useState(false)

  function onDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault()
    setDragging(false)
    const file = event.dataTransfer.files[0]
    if (file && !reading) onFile(file)
  }

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:gap-6">
      <section className={cn(card, 'min-w-0 p-4 sm:p-6')}>
        <SectionHeading number="01" color={BLUE} title="Get the template">
          Use these seven columns, one row per delegate. Your zone is added for you.
        </SectionHeading>
        <div className="mt-5 min-w-0">
          <TemplatePreview />
        </div>
        <button
          type="button"
          className={cn(glassButton, 'mt-5 max-sm:w-full max-sm:justify-center')}
          onClick={() => downloadTextFile('itplc-2027-participants-template.csv', templateCsv())}
        >
          <Download aria-hidden className="size-4" />
          Download template
        </button>
      </section>

      <section className={cn(card, 'min-w-0 p-4 sm:p-6')}>
        <SectionHeading number="02" color={PINK} title="Upload and check your file">
          Nothing is saved until you review your file and confirm.
        </SectionHeading>

        <label
          htmlFor="csv-file"
          onDragOver={(event) => {
            event.preventDefault()
            setDragging(true)
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={cn(
            'mt-5 grid cursor-pointer justify-items-center gap-3 rounded-3xl border-2 border-dashed px-4 py-10 text-center transition-colors has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring sm:px-6 sm:py-14',
            dragging ? 'border-primary bg-primary/5' : 'border-border bg-white hover:border-primary/50 hover:bg-primary/[0.03]',
            reading && 'pointer-events-none opacity-80',
          )}
        >
          <input
            id="csv-file"
            type="file"
            accept=".csv,text/csv"
            disabled={reading}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) onFile(file)
            }}
          />
          <span className="grid size-14 place-items-center rounded-full bg-primary/10 text-primary">
            {reading ? <LoaderCircle aria-hidden className="size-6 animate-spin motion-reduce:animate-none" /> : <Upload aria-hidden className="size-6" />}
          </span>

          {/* Phones can't drag and drop, so they get a "tap" message */}
          <span className="font-semibold">
            {reading ? (
              'Reading your file…'
            ) : (
              <>
                <span className="sm:hidden">Tap to choose your CSV file</span>
                <span className="hidden sm:inline">Drop your CSV file here, or click to choose one</span>
              </>
            )}
          </span>
          <span className="text-sm text-muted-foreground">One row per delegate. Up to {MAX_IMPORT_ROWS.toLocaleString('en-NG')} rows.</span>
        </label>

        <p role="status" className="sr-only">
          {reading ? 'Reading your file' : ''}
        </p>

        {error ? (
          <p role="alert" className="mt-4 flex items-start gap-2.5 rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
            <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
            {error}
          </p>
        ) : null}
      </section>
    </div>
  )
}