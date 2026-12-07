// import { toCsv } from './csv'
// import { TEMPLATE_HEADERS, type PreviewRow } from './validate'

// export function templateCsv(): string {
//   return toCsv([[...TEMPLATE_HEADERS]])
// }

// /** Rows that could not be imported, with the reason, so the zone can correct and re-upload them. */
// export function rejectedRowsCsv(rows: readonly PreviewRow[]): string {
//   return toCsv([[...TEMPLATE_HEADERS, 'Error'], ...rows.map((row) => [...row.cells, row.errors.join('; ')])])
// }

// export function downloadTextFile(filename: string, content: string): void {
//   const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
//   const link = document.createElement('a')
//   link.href = url
//   link.download = filename
//   link.click()
//   URL.revokeObjectURL(url)
// }

// import { toCsv } from './csv'
// import { TEMPLATE_HEADERS, type PreviewRow } from './validate'

// /** Largest CSV we will read in the browser. */
// export const MAX_FILE_BYTES = 2 * 1024 * 1024

// export function templateCsv(): string {
//   return toCsv([[...TEMPLATE_HEADERS]])
// }

// /** Rows that could not be imported, with the reason, so the zone can correct and re-upload them. */
// export function rejectedRowsCsv(rows: readonly PreviewRow[]): string {
//   return toCsv([[...TEMPLATE_HEADERS, 'Error'], ...rows.map((row) => [...row.cells, row.errors.join('; ')])])
// }

// export function downloadTextFile(filename: string, content: string): void {
//   const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
//   const link = document.createElement('a')
//   link.href = url
//   link.download = filename
//   link.click()
//   URL.revokeObjectURL(url)
// }

import { toCsv } from './csv'
import { TEMPLATE_HEADERS, type PreviewRow } from './validate'

/** Largest CSV we will read in the browser. */
export const MAX_FILE_BYTES = 2 * 1024 * 1024

export function templateCsv(): string {
  return toCsv([[...TEMPLATE_HEADERS]])
}

/** Rows that could not be imported, with the reason, so the zone can correct and re-upload them. */
export function rejectedRowsCsv(rows: readonly PreviewRow[]): string {
  return toCsv([[...TEMPLATE_HEADERS, 'Error'], ...rows.map((row) => [...row.cells, row.errors.join('; ')])])
}

export function downloadTextFile(filename: string, content: string): void {
  const url = URL.createObjectURL(new Blob([content], { type: 'text/csv;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}