import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { GlassCard } from '@/components/shared/GlassCard'
import { COUNTS_QUERY_KEY } from '@/features/dashboard/api'
import { AGE_RANGES, DESIGNATIONS, TITLES } from '@/types/domain'
import { fetchZoneParticipantNames, importRegistrations } from './api'
import { downloadTextFile, rejectedRowsCsv, templateCsv } from './files'
import { MAX_IMPORT_ROWS, TEMPLATE_HEADERS, flagDuplicates, parseImportFile, type ParsedFile, type PreviewRow } from './validate'

const MAX_FILE_BYTES = 2 * 1024 * 1024

type Stage =
  | { kind: 'idle' }
  | { kind: 'checking' }
  | { kind: 'preview'; fileName: string; parsed: ParsedFile }
  | { kind: 'done'; imported: number; skipped: number; rejected: PreviewRow[] }

const buttonClass =
  'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:opacity-60'
const primaryButton = `${buttonClass} bg-primary text-primary-foreground hover:bg-primary/90`
const glassButton = `${buttonClass} border border-border bg-white/60 hover:bg-white`

export function BulkUploadPanel() {
  const queryClient = useQueryClient()
  const [stage, setStage] = useState<Stage>({ kind: 'idle' })
  const [included, setIncluded] = useState<ReadonlySet<number>>(new Set())
  const [onlyAttention, setOnlyAttention] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: importRegistrations,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['participants'] }),
        queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: ['zone-participant-names'] }),
      ])
    },
  })

  async function handleFile(file: File) {
    setLoadError(null)
    save.reset()
    if (file.size > MAX_FILE_BYTES) {
      setLoadError('That file is too large. A CSV of participants should be well under 2 MB.')
      return
    }
    setStage({ kind: 'checking' })
    try {
      const parsed = parseImportFile(await file.text())
      if (parsed.fileErrors.length > 0) {
        setStage({ kind: 'preview', fileName: file.name, parsed })
        return
      }
      // Duplicates are checked against everyone already in this zone. If that check fails we stop,
      // rather than risk importing people twice without review.
      const existing = await queryClient.fetchQuery({ queryKey: ['zone-participant-names'], queryFn: fetchZoneParticipantNames, staleTime: 0 })
      setIncluded(new Set())
      setStage({ kind: 'preview', fileName: file.name, parsed: { ...parsed, rows: flagDuplicates(parsed.rows, existing) } })
    } catch {
      setLoadError('We could not read that file or check it for duplicates. Please try again.')
      setStage({ kind: 'idle' })
    }
  }

  const reset = () => {
    setStage({ kind: 'idle' })
    setIncluded(new Set())
    save.reset()
  }

  if (stage.kind === 'done') {
    return (
      <GlassCard className="max-w-2xl">
        <h2 className="text-xl font-bold">Import complete</h2>
        <ul className="mt-3 grid gap-1 text-sm">
          <li>
            <strong>{stage.imported}</strong> participants added to your zone.
          </li>
          {stage.skipped > 0 ? (
            <li>
              <strong>{stage.skipped}</strong> possible duplicates were left out after review.
            </li>
          ) : null}
          {stage.rejected.length > 0 ? (
            <li>
              <strong>{stage.rejected.length}</strong> rows had errors and were not imported.
            </li>
          ) : null}
        </ul>
        <div className="mt-6 flex flex-wrap gap-3">
          {stage.rejected.length > 0 ? (
            <button type="button" className={glassButton} onClick={() => downloadTextFile('itplc-2027-rows-to-fix.csv', rejectedRowsCsv(stage.rejected))}>
              <Download aria-hidden className="size-4" />
              Download rows to fix
            </button>
          ) : null}
          <Link to={paths.zone.delegates} className={glassButton}>
            View delegates
          </Link>
          <button type="button" className={primaryButton} onClick={reset}>
            Upload another file
          </button>
        </div>
      </GlassCard>
    )
  }

  const preview = stage.kind === 'preview' ? stage : null
  const rows = preview?.parsed.rows ?? []
  const clean = rows.filter((row) => row.data && row.duplicates.length === 0)
  const review = rows.filter((row) => row.data && row.duplicates.length > 0)
  const errors = rows.filter((row) => !row.data)
  const toImport = [...clean, ...review.filter((row) => included.has(row.rowNumber))]
  const skipped = review.length - (toImport.length - clean.length)
  const shown = onlyAttention ? rows.filter((row) => !row.data || row.duplicates.length > 0) : rows

  return (
    <div className="grid gap-6">
      <GlassCard className="max-w-3xl">
        <h2 className="text-xl font-bold">1. Get the template</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Fill in one row per participant using these columns, in any order: {TEMPLATE_HEADERS.join(', ')}. Do not add parent or guardian details or a zone: your account decides the zone.
        </p>
        <dl className="mt-4 grid gap-1 text-sm">
          <div><dt className="inline font-semibold">Designation: </dt><dd className="inline">{DESIGNATIONS.join(', ')}</dd></div>
          <div><dt className="inline font-semibold">Title: </dt><dd className="inline">{TITLES.join(', ')}</dd></div>
          <div><dt className="inline font-semibold">Age Range: </dt><dd className="inline">{AGE_RANGES.join(', ')}</dd></div>
          <div><dt className="inline font-semibold">Payment Status: </dt><dd className="inline">Yes or No, for every row</dd></div>
        </dl>
        <button type="button" className={`${glassButton} mt-5`} onClick={() => downloadTextFile('itplc-2027-participants-template.csv', templateCsv())}>
          <Download aria-hidden className="size-4" />
          Download template
        </button>
      </GlassCard>

      <GlassCard className="max-w-3xl">
        <h2 className="text-xl font-bold">2. Upload and check your file</h2>
        <p className="mt-2 text-sm text-muted-foreground">Nothing is saved until you review the preview and confirm. Up to {MAX_IMPORT_ROWS} participants per file.</p>
        <div className="mt-4">
          <label htmlFor="csv-file" className="mb-1.5 block text-sm font-semibold">
            CSV file
          </label>
          <input
            id="csv-file"
            type="file"
            accept=".csv,text/csv"
            disabled={stage.kind === 'checking' || save.isPending}
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void handleFile(file)
            }}
            className="block w-full text-sm file:mr-4 file:rounded-full file:border-0 file:bg-primary file:px-5 file:py-2.5 file:text-sm file:font-semibold file:text-primary-foreground"
          />
        </div>
        {stage.kind === 'checking' ? (
          <p role="status" className="mt-3 text-sm text-muted-foreground">
            Checking your file…
          </p>
        ) : null}
        {loadError ? (
          <p role="alert" className="mt-3 text-sm font-medium text-destructive">
            {loadError}
          </p>
        ) : null}
      </GlassCard>

      {preview && preview.parsed.fileErrors.length > 0 ? (
        <GlassCard className="max-w-3xl">
          <h2 className="text-xl font-bold">          This file can’t be used</h2>
          <ul role="alert" className="mt-3 list-disc pl-5 text-sm text-destructive">
            {preview.parsed.fileErrors.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        </GlassCard>
      ) : null}

      {preview && preview.parsed.fileErrors.length === 0 ? (
        <GlassCard className="p-0">
          <div className="p-6">
            <h2 className="text-xl font-bold">3. Review “{preview.fileName}”</h2>
            {preview.parsed.notices.map((notice) => (
              <p key={notice} className="mt-2 text-sm text-muted-foreground">
                {notice}
              </p>
            ))}
            <dl className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Rows in file', rows.length],
                ['Ready to import', clean.length],
                ['Possible duplicates', review.length],
                ['Rows with errors', errors.length],
              ].map(([label, value]) => (
                <div key={label} className="rounded-2xl border border-border bg-white/50 px-4 py-3">
                  <dt className="text-xs text-muted-foreground">{label}</dt>
                  <dd className="font-display text-2xl font-bold">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-4 text-sm text-muted-foreground">
              Rows with errors are left out so the rest can be imported, and you can download them to fix. Possible duplicates share a name and surname with someone already in your zone or earlier in
              this file; tick “Import anyway” only if they are different people. Rows marked Yes are recorded as paid on your zone’s word.
            </p>
            <label className="mt-4 flex items-center gap-2 text-sm font-medium">
              <input type="checkbox" checked={onlyAttention} onChange={(event) => setOnlyAttention(event.target.checked)} className="size-4 accent-primary" />
              Only show rows that need attention
            </label>
          </div>

          <div className="max-h-[28rem] overflow-auto px-2">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">Preview of the uploaded file</caption>
              <thead className="sticky top-0 bg-white/90 text-muted-foreground backdrop-blur">
                <tr>
                  {['Row', 'Name', 'KingsChat', 'Designation', 'Age range', 'Paid', 'Check'].map((heading) => (
                    <th key={heading} scope="col" className="px-3 py-2 font-medium">
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {shown.map((row) => (
                  <tr key={row.rowNumber} className="border-t border-border align-top">
                    <td className="px-3 py-2">{row.rowNumber}</td>
                    <td className="px-3 py-2">{row.data ? `${row.data.first_name} ${row.data.surname}` : `${row.cells[0] ?? ''} ${row.cells[1] ?? ''}`.trim() || '(blank)'}</td>
                    <td className="px-3 py-2">{row.data?.kingschat_username ?? row.cells[2]}</td>
                    <td className="px-3 py-2">{row.data ? `${row.data.title}, ${row.data.designation}` : row.cells[3]}</td>
                    <td className="px-3 py-2">{row.data?.age_range ?? row.cells[5]}</td>
                    <td className="px-3 py-2">{row.data ? (row.data.payment_status === 'paid' ? 'Yes' : 'No') : row.cells[6]}</td>
                    <td className="px-3 py-2">
                      {!row.data ? (
                        <ul className="list-disc pl-4 text-destructive">
                          {row.errors.map((message) => (
                            <li key={message}>{message}</li>
                          ))}
                        </ul>
                      ) : row.duplicates.length > 0 ? (
                        <div>
                          <ul className="list-disc pl-4">
                            {row.duplicates.map((match) => (
                              <li key={match.description}>{match.description}</li>
                            ))}
                          </ul>
                          <label className="mt-1 flex items-center gap-2 font-medium">
                            <input
                              type="checkbox"
                              className="size-4 accent-primary"
                              checked={included.has(row.rowNumber)}
                              onChange={(event) =>
                                setIncluded((current) => {
                                  const next = new Set(current)
                                  if (event.target.checked) next.add(row.rowNumber)
                                  else next.delete(row.rowNumber)
                                  return next
                                })
                              }
                              aria-label={`Import anyway: row ${row.rowNumber}`}
                            />
                            Import anyway
                          </label>
                        </div>
                      ) : (
                        'Ready'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center gap-3 p-6">
            {save.isError ? (
              <p role="alert" className="w-full text-sm font-medium text-destructive">
                The import failed and nothing was saved. Please try again.
              </p>
            ) : null}
            <button
              type="button"
              disabled={toImport.length === 0 || save.isPending}
              className={primaryButton}
              onClick={() =>
                save.mutate(
                  {
                    fileName: preview.fileName,
                    rows: toImport.map((row) => row.data!),
                    rowsInFile: rows.length,
                    rowsRejected: errors.length,
                    rowsSkipped: skipped,
                  },
                  { onSuccess: (result) => setStage({ kind: 'done', imported: result.imported, skipped, rejected: errors }) },
                )
              }
            >
              {save.isPending ? 'Importing…' : `Import ${toImport.length} participant${toImport.length === 1 ? '' : 's'}`}
            </button>
            <button type="button" className={glassButton} onClick={reset} disabled={save.isPending}>
              Cancel
            </button>
          </div>
        </GlassCard>
      ) : null}
    </div>
  )
}
