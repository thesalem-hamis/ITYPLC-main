import { Download, FileSpreadsheet, LoaderCircle, TriangleAlert, Upload } from 'lucide-react'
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
        <div className="mt-5 flex flex-wrap gap-2">
          <a
            href="/assets/ITYPLC%202027%20Delegate%20Upload%20Template.xlsx"
            download="ITYPLC 2027 Delegate Upload Template.xlsx"
            className={cn(glassButton, 'max-sm:w-full max-sm:justify-center')}
          >
            <FileSpreadsheet aria-hidden className="size-4" />
            Download template
          </a>
          <button
            type="button"
            className={cn(glassButton, 'max-sm:w-full max-sm:justify-center')}
            onClick={() => downloadTextFile('ityplc-2027-participants-template.csv', templateCsv())}
          >
            <Download aria-hidden className="size-4" />
            Download template (CSV)
          </button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">Fill in the Excel template (it has dropdowns for Title, Designation and Age Range), then Save As CSV and upload that file.</p>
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

// import { CloudUpload, Download, FileText, Info, LoaderCircle, TriangleAlert, X } from 'lucide-react'
// import { useState, type DragEvent } from 'react'

// import { BLUE, PINK } from '@/features/auth/authStyles'
// import { cn } from '@/lib/utils'
// import { MAX_FILE_BYTES, downloadTextFile, templateCsv } from './files'
// import { card, glassButton, primaryButton } from './importStyles'
// import { infoBanner } from './infoBanner'
// import { TemplatePreview } from './TemplatePreview'
// import { MAX_IMPORT_ROWS } from './validate'

// interface UploadStepProps {
//   /** Called when the person presses Continue with a file chosen. */
//   onFile: (file: File) => void
//   /** True while the chosen file is being read */
//   reading: boolean
//   error: string | null
// }

// const looksLikeCsv = (file: File) => /\.csv$/i.test(file.name) || file.type === 'text/csv'

// function SectionHeading({ number, color, title, children }: { number: string; color: string; title: string; children: string }) {
//   return (
//     <div className="flex items-start gap-3.5">
//       <span className="grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold text-white" style={{ backgroundColor: color }}>
//         {number}
//       </span>
//       <div className="min-w-0">
//         <h2 className="font-display text-lg font-bold sm:text-xl">{title}</h2>
//         <p className="mt-1 text-sm text-muted-foreground">{children}</p>
//       </div>
//     </div>
//   )
// }

// export function UploadStep({ onFile, reading, error }: UploadStepProps) {
//   const [dragging, setDragging] = useState(false)
//   const [staged, setStaged] = useState<File | null>(null)
//   const [localError, setLocalError] = useState<string | null>(null)

//   function stage(file: File | undefined) {
//     if (!file || reading) return
//     if (!looksLikeCsv(file)) return setLocalError('Please choose a .csv file. Export your spreadsheet as CSV first.')
//     if (file.size > MAX_FILE_BYTES) return setLocalError('That file is too large. A CSV of delegates should be well under 2 MB.')
//     setLocalError(null)
//     setStaged(file)
//   }

//   function onDrop(event: DragEvent<HTMLLabelElement>) {
//     event.preventDefault()
//     setDragging(false)
//     stage(event.dataTransfer.files[0])
//   }

//   const shownError = localError ?? error

//   return (
//     <div className="grid grid-cols-[minmax(0,1fr)] gap-5 sm:gap-6">
//       {/* 1. Template first */}
//       <section className={cn(card, 'min-w-0 p-4 sm:p-6')}>
//         <SectionHeading number="01" color={BLUE} title="Get the template">
//           Use these seven columns, one row per delegate. Your zone is added for you.
//         </SectionHeading>
//         <div className="mt-5 min-w-0">
//           <TemplatePreview />
//         </div>
//         <button type="button" className={cn(glassButton, 'mt-5 max-sm:w-full max-sm:justify-center')} onClick={() => downloadTextFile('itplc-2027-participants-template.csv', templateCsv())}>
//           <Download aria-hidden className="size-4" />
//           Download template
//         </button>
//       </section>

//       {/* 2. Then upload */}
//       <section className={cn(card, 'min-w-0 p-4 sm:p-6')}>
//         <SectionHeading number="02" color={PINK} title="Upload and check your file">
//           Nothing is saved until you review your file and confirm.
//         </SectionHeading>

//         {staged ? (
//           <div className="mt-5 flex items-center justify-between gap-3 rounded-3xl border-2 border-dashed border-primary/40 bg-primary/5 px-4 py-8 sm:px-6">
//             <div className="flex min-w-0 items-center gap-3">
//               <span className="grid size-11 shrink-0 place-items-center rounded-full bg-primary/10 text-primary" aria-hidden>
//                 <FileText className="size-5" />
//               </span>
//               <div className="min-w-0">
//                 <p className="truncate text-sm font-semibold">{staged.name}</p>
//                 <p className="text-xs text-muted-foreground">{(staged.size / 1024).toFixed(1)} KB · ready to check</p>
//               </div>
//             </div>
//             <button
//               type="button"
//               aria-label="Remove file"
//               disabled={reading}
//               onClick={() => setStaged(null)}
//               className="grid size-9 shrink-0 place-items-center rounded-full hover:bg-muted focus-visible:outline-2 focus-visible:outline-ring disabled:opacity-50"
//             >
//               <X aria-hidden className="size-4" />
//             </button>
//           </div>
//         ) : (
//           <label
//             htmlFor="csv-file"
//             onDragOver={(event) => {
//               event.preventDefault()
//               setDragging(true)
//             }}
//             onDragLeave={() => setDragging(false)}
//             onDrop={onDrop}
//             className={cn(
//               'mt-5 grid cursor-pointer justify-items-center gap-3 rounded-3xl border-2 border-dashed px-4 py-10 text-center transition-colors has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-ring sm:px-6 sm:py-14',
//               dragging ? 'border-primary bg-primary/5' : 'border-border bg-white hover:border-primary/50 hover:bg-primary/[0.03]',
//             )}
//           >
//             <input
//               id="csv-file"
//               type="file"
//               accept=".csv,text/csv"
//               className="sr-only"
//               onChange={(event) => {
//                 const file = event.target.files?.[0]
//                 event.target.value = ''
//                 stage(file)
//               }}
//             />
//             <span className="grid size-14 place-items-center rounded-full bg-primary/10 text-primary" aria-hidden>
//               <CloudUpload className="size-6" />
//             </span>
//             <span className="font-semibold">
//               <span className="sm:hidden">Tap to choose your CSV file</span>
//               <span className="hidden sm:inline">Drag and drop your CSV here</span>
//             </span>
//             <span className="text-sm text-muted-foreground">
//               or <span className="font-semibold text-primary">click to browse</span>
//             </span>
//             <span className="text-xs text-muted-foreground">
//               Supported format: .csv &nbsp;|&nbsp; Max size 2 MB &nbsp;|&nbsp; Up to {MAX_IMPORT_ROWS.toLocaleString('en-NG')} rows
//             </span>
//           </label>
//         )}

//         {shownError ? (
//           <p role="alert" className="mt-4 flex items-start gap-2.5 rounded-2xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm font-medium text-destructive">
//             <TriangleAlert aria-hidden className="mt-0.5 size-4 shrink-0" />
//             {shownError}
//           </p>
//         ) : null}

//         <p className={cn(infoBanner, 'mt-4')}>
//           <Info aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
//           Ensure your file follows the template format for a successful upload.
//         </p>
//       </section>

//       <div className="flex justify-end">
//         <button type="button" className={cn(primaryButton, 'max-sm:justify-center')} disabled={!staged || reading} onClick={() => staged && onFile(staged)}>
//           {reading ? (
//             <>
//               <LoaderCircle aria-hidden className="size-4 animate-spin motion-reduce:animate-none" />
//               Reading your file…
//             </>
//           ) : (
//             'Continue →'
//           )}
//         </button>
//       </div>
//       <p role="status" className="sr-only">
//         {reading ? 'Reading your file' : ''}
//       </p>
//     </div>
//   )
// }