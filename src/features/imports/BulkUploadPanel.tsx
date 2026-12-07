import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { COUNTS_QUERY_KEY } from '@/features/dashboard/api'
import { fetchZoneParticipantNames, importRegistrations, type ImportRequest } from './api'
import { parseCsv } from './csv'
import { DoneStep } from './DoneStep'
import { ImportStepper, type ImportStep } from './ImportStepper'
import { MatchColumnsStep } from './MatchColumnsStep'
import { autoMatch, columnLabels, emptyMapping, ignoredColumnNotices, mappingComplete, remapToTemplate, type Mapping, type TemplateHeader } from './mapping'
import { ReviewStep, type ImportRequestDetails } from './ReviewStep'
import { UploadStep } from './UploadStep'
import { MAX_IMPORT_ROWS, flagDuplicates, parseImportFile, type ParsedFile, type PreviewRow } from './validate'

const MAX_FILE_BYTES = 2 * 1024 * 1024

interface Source {
  fileName: string
  headers: string[]
  /** Everything under the heading row, in order (blank lines included so row numbers stay true) */
  rows: string[][]
}

interface DoneResult {
  imported: number
  skipped: number
  rejected: PreviewRow[]
}

interface BulkUploadPanelProps {
  /** Set by HQ administrators to import into a chosen zone; zone admins omit it. */
  zoneId?: string | null
}

/**
 * Upload -> Match columns -> Review -> Done. Nothing is saved until the last confirmation.
 * Whatever the file's headings are, the matched columns are rewritten into the approved template
 * and checked by the same validation as before, so the rules for what can be imported are unchanged.
 */
export function BulkUploadPanel({ zoneId = null }: BulkUploadPanelProps = {}) {
  const queryClient = useQueryClient()
  const participantNamesKey = ['zone-participant-names', zoneId] as const
  const [step, setStep] = useState<ImportStep>('upload')
  const [source, setSource] = useState<Source | null>(null)
  const [mapping, setMapping] = useState<Mapping>(emptyMapping)
  const [parsed, setParsed] = useState<ParsedFile | null>(null)
  const [done, setDone] = useState<DoneResult | null>(null)
  const [reading, setReading] = useState(false)
  const [checking, setChecking] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [matchError, setMatchError] = useState<string | null>(null)

  const save = useMutation({
    mutationFn: (request: ImportRequest) => importRegistrations(request, zoneId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['participants'] }),
        queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: participantNamesKey }),
      ])
    },
  })

  async function handleFile(file: File) {
    setLoadError(null)
    save.reset()
    if (file.size > MAX_FILE_BYTES) {
      setLoadError('That file is too large. A CSV of delegates should be well under 2 MB.')
      return
    }
    setReading(true)
    try {
      const records = parseCsv(await file.text())
      const headers = records[0] ?? []
      if (records.length === 0 || headers.every((cell) => cell.trim() === '')) {
        setLoadError('The file is empty.')
        return
      }
      const rows = records.slice(1)
      const filled = rows.filter((row) => row.some((cell) => cell.trim() !== '')).length
      if (filled === 0) {
        setLoadError('The file has a header row but no delegates.')
        return
      }
      if (filled > MAX_IMPORT_ROWS) {
        setLoadError(`An import is limited to ${MAX_IMPORT_ROWS.toLocaleString('en-NG')} delegates. Split the file and upload it in parts.`)
        return
      }
      setSource({ fileName: file.name, headers, rows })
      setMapping(autoMatch(headers))
      setMatchError(null)
      setStep('match')
    } catch {
      setLoadError('We could not read that file. Please try again.')
    } finally {
      setReading(false)
    }
  }

  async function checkAndReview() {
    if (!source || !mappingComplete(mapping)) return
    setMatchError(null)
    setChecking(true)
    try {
      const result = parseImportFile(remapToTemplate(source.rows, mapping))
      if (result.fileErrors.length > 0) {
        setMatchError(result.fileErrors.join(' '))
        return
      }
      // Duplicates are checked against everyone already in this zone. If that check fails we stop,
      // rather than risk importing people twice without review.
      const existing = await queryClient.fetchQuery({ queryKey: participantNamesKey, queryFn: () => fetchZoneParticipantNames(zoneId), staleTime: 0 })
      setParsed({
        ...result,
        notices: [...ignoredColumnNotices(source.headers, mapping), ...result.notices],
        rows: flagDuplicates(result.rows, existing),
      })
      save.reset()
      setStep('review')
    } catch {
      setMatchError('We could not check your file for duplicates. Please try again.')
    } finally {
      setChecking(false)
    }
  }

  function startOver() {
    setStep('upload')
    setSource(null)
    setParsed(null)
    setDone(null)
    setMapping(emptyMapping())
    setLoadError(null)
    setMatchError(null)
    save.reset()
  }

  function runImport(details: ImportRequestDetails) {
    if (!source) return
    save.mutate(
      {
        fileName: source.fileName,
        rows: details.rows,
        rowsInFile: details.rowsInFile,
        rowsRejected: details.rowsRejected,
        rowsSkipped: details.rowsSkipped,
      },
      {
        onSuccess: (result) => {
          setDone({ imported: result.imported, skipped: details.rowsSkipped, rejected: details.rejected })
          setStep('done')
        },
      },
    )
  }

  return (
    <div className="grid min-w-0 max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 sm:gap-8">
      <ImportStepper step={step} />

      {/* Keyed by step so each stage eases in */}
      <div key={step} className="animate-in fade-in-0 slide-in-from-bottom-2 min-w-0 duration-300 motion-reduce:animate-none">
        {step === 'upload' ? <UploadStep onFile={(file) => void handleFile(file)} reading={reading} error={loadError} /> : null}

        {step === 'match' && source ? (
          <MatchColumnsStep
            fileName={source.fileName}
            labels={columnLabels(source.headers)}
            rows={source.rows}
            mapping={mapping}
            onChange={(header: TemplateHeader, column) => setMapping((current) => ({ ...current, [header]: column }))}
            onBack={startOver}
            onContinue={() => void checkAndReview()}
            checking={checking}
            error={matchError}
          />
        ) : null}

        {step === 'review' && source && parsed ? (
          <ReviewStep fileName={source.fileName} parsed={parsed} onBack={() => setStep('match')} onImport={runImport} saving={save.isPending} saveError={save.isError} />
        ) : null}

        {step === 'done' && done ? <DoneStep imported={done.imported} skipped={done.skipped} rejected={done.rejected} onReset={startOver} /> : null}
      </div>
    </div>
  )
}

// import { useMutation, useQueryClient } from '@tanstack/react-query'
// import { useState } from 'react'

// import { COUNTS_QUERY_KEY } from '@/features/dashboard/api'
// import { fetchZoneParticipantNames, importRegistrations, type ImportRequest } from './api'
// import { parseCsv } from './csv'
// import { DoneStep } from './DoneStep'
// import { MAX_FILE_BYTES } from './files'
// import { ImportStepper, type ImportStep } from './ImportStepper'
// import { MatchColumnsStep } from './MatchColumnsStep'
// import { autoMatch, columnLabels, emptyMapping, ignoredColumnNotices, mappingComplete, remapToTemplate, type Mapping, type TemplateHeader } from './mapping'
// import { ReviewStep, type ImportRequestDetails } from './ReviewStep'
// import { UploadStep } from './UploadStep'
// import { MAX_IMPORT_ROWS, flagDuplicates, parseImportFile, type ParsedFile, type PreviewRow } from './validate'

// interface Source {
//   fileName: string
//   headers: string[]
//   /** Everything under the heading row, in order (blank lines included so row numbers stay true) */
//   rows: string[][]
// }

// interface DoneResult {
//   total: number
//   imported: number
//   skipped: number
//   rejected: PreviewRow[]
// }

// interface BulkUploadPanelProps {
//   /** Set by HQ administrators to import into a chosen zone; zone admins omit it. */
//   zoneId?: string | null
// }

// /**
//  * Upload -> Match columns -> Review -> Done. Nothing is saved until the last confirmation.
//  * Whatever the file's headings are, the matched columns are rewritten into the approved template
//  * and checked by the same validation as before, so the rules for what can be imported are unchanged.
//  */
// export function BulkUploadPanel({ zoneId = null }: BulkUploadPanelProps = {}) {
//   const queryClient = useQueryClient()
//   const participantNamesKey = ['zone-participant-names', zoneId] as const
//   const [step, setStep] = useState<ImportStep>('upload')
//   const [source, setSource] = useState<Source | null>(null)
//   const [mapping, setMapping] = useState<Mapping>(emptyMapping)
//   const [parsed, setParsed] = useState<ParsedFile | null>(null)
//   const [done, setDone] = useState<DoneResult | null>(null)
//   const [reading, setReading] = useState(false)
//   const [checking, setChecking] = useState(false)
//   const [loadError, setLoadError] = useState<string | null>(null)
//   const [matchError, setMatchError] = useState<string | null>(null)

//   const save = useMutation({
//     mutationFn: (request: ImportRequest) => importRegistrations(request, zoneId),
//     onSuccess: async () => {
//       await Promise.all([
//         queryClient.invalidateQueries({ queryKey: ['participants'] }),
//         queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
//         queryClient.invalidateQueries({ queryKey: participantNamesKey }),
//       ])
//     },
//   })

//   async function handleFile(file: File) {
//     setLoadError(null)
//     save.reset()
//     if (file.size > MAX_FILE_BYTES) {
//       setLoadError('That file is too large. A CSV of delegates should be well under 2 MB.')
//       return
//     }
//     setReading(true)
//     try {
//       const records = parseCsv(await file.text())
//       const headers = records[0] ?? []
//       if (records.length === 0 || headers.every((cell) => cell.trim() === '')) {
//         setLoadError('The file is empty.')
//         return
//       }
//       const rows = records.slice(1)
//       const filled = rows.filter((row) => row.some((cell) => cell.trim() !== '')).length
//       if (filled === 0) {
//         setLoadError('The file has a header row but no delegates.')
//         return
//       }
//       if (filled > MAX_IMPORT_ROWS) {
//         setLoadError(`An import is limited to ${MAX_IMPORT_ROWS.toLocaleString('en-NG')} delegates. Split the file and upload it in parts.`)
//         return
//       }
//       setSource({ fileName: file.name, headers, rows })
//       setMapping(autoMatch(headers))
//       setMatchError(null)
//       setStep('match')
//     } catch {
//       setLoadError('We could not read that file. Please try again.')
//     } finally {
//       setReading(false)
//     }
//   }

//   async function checkAndReview() {
//     if (!source || !mappingComplete(mapping)) return
//     setMatchError(null)
//     setChecking(true)
//     try {
//       const result = parseImportFile(remapToTemplate(source.rows, mapping))
//       if (result.fileErrors.length > 0) {
//         setMatchError(result.fileErrors.join(' '))
//         return
//       }
//       // Duplicates are checked against everyone already in this zone. If that check fails we stop,
//       // rather than risk importing people twice without review.
//       const existing = await queryClient.fetchQuery({ queryKey: participantNamesKey, queryFn: () => fetchZoneParticipantNames(zoneId), staleTime: 0 })
//       setParsed({
//         ...result,
//         notices: [...ignoredColumnNotices(source.headers, mapping), ...result.notices],
//         rows: flagDuplicates(result.rows, existing),
//       })
//       save.reset()
//       setStep('review')
//     } catch {
//       setMatchError('We could not check your file for duplicates. Please try again.')
//     } finally {
//       setChecking(false)
//     }
//   }

//   function startOver() {
//     setStep('upload')
//     setSource(null)
//     setParsed(null)
//     setDone(null)
//     setMapping(emptyMapping())
//     setLoadError(null)
//     setMatchError(null)
//     save.reset()
//   }

//   function runImport(details: ImportRequestDetails) {
//     if (!source) return
//     save.mutate(
//       {
//         fileName: source.fileName,
//         rows: details.rows,
//         rowsInFile: details.rowsInFile,
//         rowsRejected: details.rowsRejected,
//         rowsSkipped: details.rowsSkipped,
//       },
//       {
//         onSuccess: (result) => {
//           setDone({ total: details.rowsInFile, imported: result.imported, skipped: details.rowsSkipped, rejected: details.rejected })
//           setStep('done')
//         },
//       },
//     )
//   }

//   return (
//     <div className="grid min-w-0 max-w-6xl grid-cols-[minmax(0,1fr)] gap-6">
//       <ImportStepper step={step} />

//       {/* Keyed by step so each stage eases in */}
//       <div key={step} className="animate-in fade-in-0 slide-in-from-bottom-2 min-w-0 duration-300 motion-reduce:animate-none">
//         {step === 'upload' ? <UploadStep onFile={(file) => void handleFile(file)} reading={reading} error={loadError} /> : null}

//         {step === 'match' && source ? (
//           <MatchColumnsStep
//             fileName={source.fileName}
//             labels={columnLabels(source.headers)}
//             rows={source.rows}
//             mapping={mapping}
//             onChange={(header: TemplateHeader, column) => setMapping((current) => ({ ...current, [header]: column }))}
//             onBack={startOver}
//             onContinue={() => void checkAndReview()}
//             checking={checking}
//             error={matchError}
//           />
//         ) : null}

//         {step === 'review' && source && parsed ? (
//           <ReviewStep fileName={source.fileName} parsed={parsed} onBack={() => setStep('match')} onImport={runImport} saving={save.isPending} saveError={save.isError} />
//         ) : null}

//         {step === 'done' && done ? <DoneStep total={done.total} imported={done.imported} skipped={done.skipped} rejected={done.rejected} onReset={startOver} /> : null}
//       </div>
//     </div>
//   )
// }

// import { useMutation, useQueryClient } from '@tanstack/react-query'
// import { useState } from 'react'

// import { COUNTS_QUERY_KEY } from '@/features/dashboard/api'
// import { fetchZoneParticipantNames, importRegistrations, type ImportRequest } from './api'
// import { parseCsv } from './csv'
// import { DoneStep } from './DoneStep'
// import { MAX_FILE_BYTES } from './files'
// import { ImportStepper, type ImportStep } from './ImportStepper'
// import { MatchColumnsStep } from './MatchColumnsStep'
// import { autoMatch, columnLabels, emptyMapping, ignoredColumnNotices, mappingComplete, remapToTemplate, type Mapping, type TemplateHeader } from './mapping'
// import { ReviewStep, type ImportRequestDetails } from './ReviewStep'
// import { UploadStep } from './UploadStep'
// import { MAX_IMPORT_ROWS, flagDuplicates, parseImportFile, type ParsedFile, type PreviewRow } from './validate'

// interface Source {
//   fileName: string
//   headers: string[]
//   /** Everything under the heading row, in order (blank lines included so row numbers stay true) */
//   rows: string[][]
// }

// interface DoneResult {
//   total: number
//   imported: number
//   skipped: number
//   rejected: PreviewRow[]
// }

// interface BulkUploadPanelProps {
//   /** Set by HQ administrators to import into a chosen zone; zone admins omit it. */
//   zoneId?: string | null
// }

// /**
//  * Upload -> Match columns -> Review -> Done. Nothing is saved until the last confirmation.
//  * Whatever the file's headings are, the matched columns are rewritten into the approved template
//  * and checked by the same validation as before, so the rules for what can be imported are unchanged.
//  */
// export function BulkUploadPanel({ zoneId = null }: BulkUploadPanelProps = {}) {
//   const queryClient = useQueryClient()
//   const participantNamesKey = ['zone-participant-names', zoneId] as const
//   const [step, setStep] = useState<ImportStep>('upload')
//   const [source, setSource] = useState<Source | null>(null)
//   const [mapping, setMapping] = useState<Mapping>(emptyMapping)
//   const [parsed, setParsed] = useState<ParsedFile | null>(null)
//   const [done, setDone] = useState<DoneResult | null>(null)
//   const [reading, setReading] = useState(false)
//   const [checking, setChecking] = useState(false)
//   const [loadError, setLoadError] = useState<string | null>(null)
//   const [matchError, setMatchError] = useState<string | null>(null)

//   const save = useMutation({
//     mutationFn: (request: ImportRequest) => importRegistrations(request, zoneId),
//     onSuccess: async () => {
//       await Promise.all([
//         queryClient.invalidateQueries({ queryKey: ['participants'] }),
//         queryClient.invalidateQueries({ queryKey: COUNTS_QUERY_KEY }),
//         queryClient.invalidateQueries({ queryKey: participantNamesKey }),
//       ])
//     },
//   })

//   async function handleFile(file: File) {
//     setLoadError(null)
//     save.reset()
//     if (file.size > MAX_FILE_BYTES) {
//       setLoadError('That file is too large. A CSV of delegates should be well under 2 MB.')
//       return
//     }
//     setReading(true)
//     try {
//       const records = parseCsv(await file.text())
//       const headers = records[0] ?? []
//       if (records.length === 0 || headers.every((cell) => cell.trim() === '')) {
//         setLoadError('The file is empty.')
//         return
//       }
//       const rows = records.slice(1)
//       const filled = rows.filter((row) => row.some((cell) => cell.trim() !== '')).length
//       if (filled === 0) {
//         setLoadError('The file has a header row but no delegates.')
//         return
//       }
//       if (filled > MAX_IMPORT_ROWS) {
//         setLoadError(`An import is limited to ${MAX_IMPORT_ROWS.toLocaleString('en-NG')} delegates. Split the file and upload it in parts.`)
//         return
//       }
//       setSource({ fileName: file.name, headers, rows })
//       setMapping(autoMatch(headers))
//       setMatchError(null)
//       setStep('match')
//     } catch {
//       setLoadError('We could not read that file. Please try again.')
//     } finally {
//       setReading(false)
//     }
//   }

//   async function checkAndReview() {
//     if (!source || !mappingComplete(mapping)) return
//     setMatchError(null)
//     setChecking(true)
//     try {
//       const result = parseImportFile(remapToTemplate(source.rows, mapping))
//       if (result.fileErrors.length > 0) {
//         setMatchError(result.fileErrors.join(' '))
//         return
//       }
//       // Duplicates are checked against everyone already in this zone. If that check fails we stop,
//       // rather than risk importing people twice without review.
//       const existing = await queryClient.fetchQuery({ queryKey: participantNamesKey, queryFn: () => fetchZoneParticipantNames(zoneId), staleTime: 0 })
//       setParsed({
//         ...result,
//         notices: [...ignoredColumnNotices(source.headers, mapping), ...result.notices],
//         rows: flagDuplicates(result.rows, existing),
//       })
//       save.reset()
//       setStep('review')
//     } catch {
//       setMatchError('We could not check your file for duplicates. Please try again.')
//     } finally {
//       setChecking(false)
//     }
//   }

//   function startOver() {
//     setStep('upload')
//     setSource(null)
//     setParsed(null)
//     setDone(null)
//     setMapping(emptyMapping())
//     setLoadError(null)
//     setMatchError(null)
//     save.reset()
//   }

//   function runImport(details: ImportRequestDetails) {
//     if (!source) return
//     save.mutate(
//       {
//         fileName: source.fileName,
//         rows: details.rows,
//         rowsInFile: details.rowsInFile,
//         rowsRejected: details.rowsRejected,
//         rowsSkipped: details.rowsSkipped,
//       },
//       {
//         onSuccess: (result) => {
//           setDone({ total: details.rowsInFile, imported: result.imported, skipped: details.rowsSkipped, rejected: details.rejected })
//           setStep('done')
//         },
//       },
//     )
//   }

//   return (
//     <div className="grid min-w-0 max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 sm:gap-8">
//       <ImportStepper step={step} />

//       {/* Keyed by step so each stage eases in */}
//       <div key={step} className="animate-in fade-in-0 slide-in-from-bottom-2 min-w-0 duration-300 motion-reduce:animate-none">
//         {step === 'upload' ? <UploadStep onFile={(file) => void handleFile(file)} reading={reading} error={loadError} /> : null}

//         {step === 'match' && source ? (
//           <MatchColumnsStep
//             fileName={source.fileName}
//             labels={columnLabels(source.headers)}
//             rows={source.rows}
//             mapping={mapping}
//             onChange={(header: TemplateHeader, column) => setMapping((current) => ({ ...current, [header]: column }))}
//             onBack={startOver}
//             onContinue={() => void checkAndReview()}
//             checking={checking}
//             error={matchError}
//           />
//         ) : null}

//         {step === 'review' && source && parsed ? (
//           <ReviewStep fileName={source.fileName} parsed={parsed} onBack={() => setStep('match')} onImport={runImport} saving={save.isPending} saveError={save.isError} />
//         ) : null}

//         {step === 'done' && done ? <DoneStep total={done.total} imported={done.imported} skipped={done.skipped} rejected={done.rejected} onReset={startOver} /> : null}
//       </div>
//     </div>
//   )
// }