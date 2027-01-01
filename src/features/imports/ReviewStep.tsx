import { useMemo, useState } from 'react'
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  FileSpreadsheet,
  LoaderCircle,
  Upload,
  XCircle,
} from 'lucide-react'

import type {
  IdentityConflict,
  ImportCandidate,
} from './api'
import type { ParsedFile, PreviewRow } from './validate'

export interface ImportRequestDetails {
  rows: ImportCandidate[]
  rowsInFile: number
  rowsRejected: number
  rowsSkipped: number
  rejected: PreviewRow[]
  overrideSelected: boolean
}

interface ReviewStepProps {
  fileName: string
  parsed: ParsedFile
  identityConflicts: IdentityConflict[]
  rowsInFile: number
  onBack: () => void
  onCorrectAndReupload: () => void
  onImport: (details: ImportRequestDetails) => void
  saving: boolean
  saveError: boolean
}

export function ReviewStep({
  fileName,
  parsed,
  identityConflicts,
  rowsInFile,
  onBack,
  onCorrectAndReupload,
  onImport,
  saving,
  saveError,
}: ReviewStepProps) {
  const [includeNameDuplicates, setIncludeNameDuplicates] = useState(false)

  const validRows = useMemo(
    () => parsed.rows.filter((row) => row.data && row.errors.length === 0),
    [parsed.rows],
  )

  const rejected = useMemo(
    () => parsed.rows.filter((row) => row.errors.length > 0 || !row.data),
    [parsed.rows],
  )

  const nameDuplicates = useMemo(
    () => validRows.filter((row) => row.duplicates.length > 0),
    [validRows],
  )

  const selectedRows = useMemo(
    () =>
      validRows.filter(
        (row) => includeNameDuplicates || row.duplicates.length === 0,
      ),
    [validRows, includeNameDuplicates],
  )


  function submit(overrideSelected: boolean) {
    const rows: ImportCandidate[] = selectedRows.map((row) => ({
      ...row.data!,
      row_number: row.rowNumber,
    }))

    onImport({
      rows,
      rowsInFile,
      rowsRejected: rejected.length,
      rowsSkipped: validRows.length - selectedRows.length,
      rejected,
      overrideSelected,
    })
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-muted-foreground">
            Review import
          </p>
          <h2 className="mt-1 text-xl font-semibold">
            Check delegates before importing
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">{fileName}</p>
        </div>

        <div className="flex items-center gap-2 rounded-lg border px-3 py-2 text-sm">
          <FileSpreadsheet className="h-4 w-4" />
          {rowsInFile.toLocaleString()} rows in file
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border p-4">
          <p className="text-sm text-muted-foreground">Valid rows</p>
          <p className="mt-1 text-2xl font-semibold">{validRows.length}</p>
        </div>

        <div className="rounded-xl border p-4">
          <p className="text-sm text-muted-foreground">Name duplicates</p>
          <p className="mt-1 text-2xl font-semibold">{nameDuplicates.length}</p>
        </div>

        <div className="rounded-xl border p-4">
          <p className="text-sm text-muted-foreground">Rejected rows</p>
          <p className="mt-1 text-2xl font-semibold">{rejected.length}</p>
        </div>
      </div>

      {parsed.notices.length > 0 && (
        <div className="rounded-xl border p-4">
          <p className="font-medium">File notices</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {parsed.notices.map((notice, index) => (
              <li key={index}>{notice}</li>
            ))}
          </ul>
        </div>
      )}

      {nameDuplicates.length > 0 && (
        <section className="space-y-3 rounded-xl border border-amber-300 bg-amber-50/50 p-4 dark:border-amber-900 dark:bg-amber-950/20">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <h3 className="font-semibold">
                Possible name duplicates ({nameDuplicates.length})
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                These delegates have names matching existing registrations or
                other rows in this file. This is a warning, not an identity
                conflict.
              </p>
            </div>
          </div>

          <div className="max-h-56 space-y-2 overflow-auto">
            {nameDuplicates.map((row) => (
              <div
                key={row.rowNumber}
                className="rounded-lg border bg-background p-3 text-sm"
              >
                <p className="font-medium">
                  Row {row.rowNumber}: {row.data?.first_name}{' '}
                  {row.data?.surname}
                </p>
                {row.duplicates.map((duplicate, index) => (
                  <p
                    key={index}
                    className="mt-1 text-muted-foreground"
                  >
                    {duplicate.description}
                  </p>
                ))}
              </div>
            ))}
          </div>

          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-1 h-4 w-4"
              checked={includeNameDuplicates}
              onChange={(event) =>
                setIncludeNameDuplicates(event.target.checked)
              }
            />
            <span>
              Include these name-duplicate rows in the import anyway.
            </span>
          </label>
        </section>
      )}

      {identityConflicts.length > 0 && (
        <section className="space-y-4 rounded-xl border border-red-300 bg-red-50/50 p-4 dark:border-red-900 dark:bg-red-950/20">
          <div className="flex items-start gap-3">
            <XCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
            <div>
              <h3 className="font-semibold text-red-800 dark:text-red-300">
                Identity conflicts found ({identityConflicts.length} rows)
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                These email addresses or KingsChat usernames are already
                reserved. Review the affected rows below.
              </p>
            </div>
          </div>

          <div className="max-h-80 space-y-3 overflow-auto">
            {identityConflicts.map((conflict) => (
              <div
                key={conflict.row_number}
                className="rounded-lg border bg-background p-3"
              >
                <p className="font-medium">
                  CSV row {conflict.row_number}:{' '}
                  {conflict.first_name} {conflict.surname}
                </p>

                <div className="mt-2 space-y-2">
                  {conflict.conflicts.map((item, index) => (
                    <div
                      key={`${conflict.row_number}-${item.field}-${index}`}
                      className="flex flex-wrap items-center justify-between gap-2 text-sm"
                    >
                      <span className="font-medium">
                        {item.field === 'email'
                          ? 'Email'
                          : item.field === 'kingschat'
                            ? 'KingsChat username'
                            : 'Identity'}
                      </span>
                      <span className="break-all text-muted-foreground">
                        {item.value ?? 'Identity became unavailable'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-red-200 bg-background p-3 text-sm dark:border-red-900">
            <p className="font-medium">What happens if you continue?</p>
            <p className="mt-1 text-muted-foreground">
              The system will record your override decision and import
              eligible rows. Rows with already-reserved email addresses or
              KingsChat usernames will remain skipped. Existing registrations
              will never be overwritten.
            </p>
          </div>

          <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onCorrectAndReupload}
              disabled={saving}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border bg-background px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Correct and re-upload
            </button>

            <button
              type="button"
              onClick={() => submit(true)}
              disabled={saving || selectedRows.length === 0}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {saving ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              Continue with override
            </button>
          </div>
        </section>
      )}

      {identityConflicts.length === 0 && (
        <div className="rounded-xl border border-emerald-300 bg-emerald-50/50 p-4 dark:border-emerald-900 dark:bg-emerald-950/20">
          <div className="flex items-center gap-2 font-medium">
            <Check className="h-5 w-5 text-emerald-600" />
            No email or KingsChat identity conflicts found.
          </div>
          <p className="mt-1 text-sm text-muted-foreground">
            {selectedRows.length} valid rows are ready to import.
          </p>
        </div>
      )}

      {rejected.length > 0 && (
        <section className="rounded-xl border p-4">
          <h3 className="font-semibold">
            Rejected rows ({rejected.length})
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            These rows contain validation errors and will not be imported.
          </p>

          <div className="mt-3 max-h-64 space-y-3 overflow-auto">
            {rejected.map((row) => (
              <div
                key={row.rowNumber}
                className="rounded-lg border p-3 text-sm"
              >
                <p className="font-medium">CSV row {row.rowNumber}</p>
                <ul className="mt-2 list-disc space-y-1 pl-5 text-red-700 dark:text-red-300">
                  {row.errors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>
      )}

      {saveError && (
        <p className="rounded-lg border border-red-300 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          The import could not be completed. Please try again. If the problem
          continues, check the database error.
        </p>
      )}

      <div className="flex flex-col-reverse justify-between gap-3 sm:flex-row">
        <button
          type="button"
          onClick={onBack}
          disabled={saving}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium hover:bg-muted disabled:opacity-50"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to column matching
        </button>

        {identityConflicts.length === 0 && (
          <button
            type="button"
            onClick={() => submit(false)}
            disabled={saving || selectedRows.length === 0}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-primary px-5 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : (
              <Upload className="h-4 w-4" />
            )}
            Import {selectedRows.length} delegates
          </button>
        )}
      </div>
    </div>
  )
}