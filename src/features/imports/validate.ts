// import { AGE_RANGES, DESIGNATIONS, TITLES } from '@/types/domain'
// import { parseCsv } from './csv'

// // The approved zone CSV template. Parent/guardian columns are deliberately NOT part of it,
// // there is no zone column (the signed-in staff account decides the zone), and no payment
// // status column: imported delegates always start unpaid and only become paid when HQ
// // confirms a voucher-backed payment submission.
// export const TEMPLATE_HEADERS = ['Surname', 'Name', 'Title', 'Designation', 'KingsChat Username', 'Phone Number', 'Age Range'] as const
// export const MAX_IMPORT_ROWS = 1000

// export interface ImportRow {
//   first_name: string
//   surname: string
//   kingschat_username: string
//   designation: string
//   title: string
//   age_range: string
//   phone: string
// }

// export interface DuplicateMatch {
//   kind: 'existing' | 'file'
//   description: string
// }

// export interface PreviewRow {
//   /** Row number as shown in a spreadsheet (the header is row 1). */
//   rowNumber: number
//   cells: string[]
//   errors: string[]
//   data: ImportRow | null
//   duplicates: DuplicateMatch[]
// }

// export interface ParsedFile {
//   fileErrors: string[]
//   notices: string[]
//   rows: PreviewRow[]
// }

// export interface ExistingParticipant {
//   first_name: string
//   surname: string
//   payment_status: 'paid' | 'unpaid' | 'refunded'
//   registration_source: 'public' | 'zone_ui' | 'zone_bulk_upload'
// }

// const normaliseHeader = (value: string) => value.replace(/^\uFEFF/, '').trim().toLowerCase().replace(/\s+/g, ' ')
// const normalisePart = (value: string) => value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()
// export const nameKey = (first: string, last: string) => `${normalisePart(first)}|${normalisePart(last)}`

// function matchOption(value: string, options: readonly string[]): string | null {
//   const wanted = value.trim().toLowerCase()
//   return options.find((option) => option.toLowerCase() === wanted) ?? null
// }

// function validateRow(get: (header: (typeof TEMPLATE_HEADERS)[number]) => string): { errors: string[]; data: ImportRow | null } {
//   const errors: string[] = []
//   const firstName = get('Name').trim()
//   const surname = get('Surname').trim()
//   if (!firstName) errors.push('Name is required')
//   else if (firstName.length > 60) errors.push('Name is too long')
//   if (!surname) errors.push('Surname is required')
//   else if (surname.length > 60) errors.push('Surname is too long')

//   const kingschat = get('KingsChat Username').trim().replace(/^@+/, '')
//   if (!kingschat) errors.push('KingsChat Username is required')
//   else if (!/^[^\s@]+$/.test(kingschat) || kingschat.length > 50) errors.push('KingsChat Username cannot contain spaces or an @ inside the name')

//   const designation = matchOption(get('Designation'), DESIGNATIONS)
//   if (!designation) errors.push(`Designation must be one of: ${DESIGNATIONS.join(', ')}`)

//   const title = matchOption(get('Title'), TITLES)
//   if (!title) errors.push(`Title must be one of: ${TITLES.join(', ')}`)

//   // Spreadsheets often turn the en dash into a hyphen; accept either and store the approved form.
//   const ageRange = matchOption(get('Age Range').trim().replace(/\s*[-–—−]\s*/g, '–'), AGE_RANGES)
//   if (!ageRange) errors.push(`Age Range must be one of: ${AGE_RANGES.join(', ')}`)

//   const phone = get('Phone Number').trim()
//   if (!phone) errors.push('Phone Number is required')
//   else if (!/^\+?[0-9][0-9\s\-()]{5,18}[0-9]$/.test(phone)) errors.push('Phone Number must be a valid phone number (digits, may start with +)')

//   if (errors.length > 0 || !designation || !title || !ageRange) return { errors, data: null }
//   return {
//     errors,
//     data: { first_name: firstName, surname, kingschat_username: kingschat, designation, title, age_range: ageRange, phone },
//   }
// }

// export function validateImportRow(fields: Record<(typeof TEMPLATE_HEADERS)[number], string>) {
//   return validateRow((header) => fields[header])
// }

// export function parseImportFile(text: string): ParsedFile {
//   const empty = (fileErrors: string[], notices: string[] = []): ParsedFile => ({ fileErrors, notices, rows: [] })
//   const records = parseCsv(text)
//   if (records.length === 0 || records[0]?.every((cell) => cell.trim() === '')) return empty(['The file is empty.'])

//   const headerRow = records[0] ?? []
//   const headers = headerRow.map(normaliseHeader)
//   const notices: string[] = []
//   const index = new Map<string, number>()
//   const fileErrors: string[] = []

//   for (const required of TEMPLATE_HEADERS) {
//     const key = normaliseHeader(required)
//     const matches = headers.flatMap((header, i) => (header === key ? [i] : []))
//     if (matches.length === 0) fileErrors.push(`Missing column: ${required}`)
//     else if (matches.length > 1) fileErrors.push(`Column appears more than once: ${required}`)
//     else index.set(key, matches[0] as number)
//   }
//   if (fileErrors.length > 0) return empty(fileErrors)

//   const known = new Set(TEMPLATE_HEADERS.map(normaliseHeader))
//   const extras = headers.filter((header) => header !== '' && !known.has(header))
//   if (extras.some((header) => /guardian|parent/.test(header))) {
//     notices.push('Parent/guardian columns are not part of the zone template. They were ignored and will not be saved.')
//   }
//   if (extras.some((header) => /^zone( id)?$/.test(header))) {
//     notices.push('Zone columns are ignored. Every participant is added to your own zone.')
//   }
//   const otherExtras = extras.filter((header) => !/guardian|parent/.test(header) && !/^zone( id)?$/.test(header))
//   if (otherExtras.length > 0) notices.push(`Unrecognised columns were ignored: ${otherExtras.join(', ')}.`)

//   const rows: PreviewRow[] = []
//   records.slice(1).forEach((cells, i) => {
//     if (cells.every((cell) => cell.trim() === '')) return // blank line
//     const get = (header: (typeof TEMPLATE_HEADERS)[number]) => cells[index.get(normaliseHeader(header)) as number] ?? ''
//     const { errors, data } = validateRow(get)
//     rows.push({ rowNumber: i + 2, cells: TEMPLATE_HEADERS.map((header) => get(header)), errors, data, duplicates: [] })
//   })

//   if (rows.length === 0) return empty(['The file has a header row but no participants.'], notices)
//   if (rows.length > MAX_IMPORT_ROWS) return empty([`An import is limited to ${MAX_IMPORT_ROWS} participants. Split the file and upload it in parts.`], notices)
//   return { fileErrors: [], notices, rows }
// }

// /**
//  * Flags potential duplicates by Name + Surname, against participants already in the zone and against
//  * earlier rows in the same file. Flagged rows are for human review: they are never rejected automatically.
//  */
// export function flagDuplicates(rows: PreviewRow[], existing: readonly ExistingParticipant[]): PreviewRow[] {
//   const existingByKey = new Map<string, ExistingParticipant[]>()
//   for (const person of existing) {
//     const key = nameKey(person.first_name, person.surname)
//     existingByKey.set(key, [...(existingByKey.get(key) ?? []), person])
//   }
//   const firstSeen = new Map<string, number>()

//   return rows.map((row) => {
//     if (!row.data) return row
//     const key = nameKey(row.data.first_name, row.data.surname)
//     const duplicates: DuplicateMatch[] = []

//     const matches = existingByKey.get(key) ?? []
//     if (matches.length > 0) {
//       const first = matches[0] as ExistingParticipant
//       const via = first.registration_source === 'public'
//         ? 'registered through the registration link'
//         : first.registration_source === 'zone_ui'
//           ? 'registered through the website/UI'
//           : 'already uploaded'
//       duplicates.push({
//         kind: 'existing',
//         description: `${matches.length === 1 ? 'A participant with this name is' : `${matches.length} participants with this name are`} already in your zone (${via}, ${first.payment_status})`,
//       })
//     }
//     const earlier = firstSeen.get(key)
//     if (earlier !== undefined) duplicates.push({ kind: 'file', description: `Same name as row ${earlier} in this file` })
//     else firstSeen.set(key, row.rowNumber)

//     return { ...row, duplicates }
//   })
// }

import { AGE_RANGES, DESIGNATIONS, TITLES } from '@/types/domain'
import { parseCsv } from './csv'

// The approved zone CSV template. Parent/guardian columns are deliberately NOT part of it,
// there is no zone column (the signed-in staff account decides the zone), and no payment
// status column: imported delegates always start unpaid and only become paid when HQ
// confirms a voucher-backed payment submission.
export const TEMPLATE_HEADERS = ['Surname', 'Name', 'Title', 'Designation', 'KingsChat Username', 'Phone Number', 'Email', 'Age Range'] as const
export const MAX_IMPORT_ROWS = 1000

export interface ImportRow {
  first_name: string
  surname: string
  kingschat_username: string
  designation: string | null
  title: string
  age_range: string
  phone: string
  email: string
}

export interface DuplicateMatch {
  kind: 'existing' | 'file'
  description: string
}

export interface PreviewRow {
  /** Row number as shown in a spreadsheet (the header is row 1). */
  rowNumber: number
  cells: string[]
  errors: string[]
  data: ImportRow | null
  duplicates: DuplicateMatch[]
}

export interface ParsedFile {
  fileErrors: string[]
  notices: string[]
  rows: PreviewRow[]
}

export interface ExistingParticipant {
  first_name: string
  surname: string
  payment_status: 'paid' | 'unpaid' | 'refunded'
  registration_source: 'public' | 'zone_ui' | 'zone_bulk_upload'
}

const normaliseHeader = (value: string) => value.replace(/^\uFEFF/, '').trim().toLowerCase().replace(/\s+/g, ' ')
const normalisePart = (value: string) => value.normalize('NFKC').toLowerCase().replace(/\s+/g, ' ').trim()
export const nameKey = (first: string, last: string) => `${normalisePart(first)}|${normalisePart(last)}`

function matchOption(value: string, options: readonly string[]): string | null {
  const wanted = value.trim().toLowerCase()
  return options.find((option) => option.toLowerCase() === wanted) ?? null
}

const normaliseLabel = (value: string) => value.normalize('NFKC').toLowerCase().replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ').trim()

/**
 * Designations written as "A/B" (e.g. "Love World Graduate Network Coordinator/Leader") accept either
 * half on its own, in any order: "...Coordinator", "...Leader" or the full "...Coordinator/Leader".
 * The matched value is always the approved designation, so what gets stored never changes.
 */
function designationAliases(designation: string): string[] {
  const full = normaliseLabel(designation)
  const slash = /^(.*?)([^\s/]+)\/([^\s/]+)$/.exec(full)
  if (!slash) return [full]
  const [, prefix = '', first = '', second = ''] = slash
  return [full, `${prefix}${first}`, `${prefix}${second}`, `${prefix}${second}/${first}`]
}

function matchDesignation(value: string): string | null {
  const wanted = normaliseLabel(value)
  if (!wanted) return null
  return DESIGNATIONS.find((option) => designationAliases(option).includes(wanted)) ?? null
}

function validateRow(get: (header: (typeof TEMPLATE_HEADERS)[number]) => string): { errors: string[]; data: ImportRow | null } {
  const errors: string[] = []
  const firstName = get('Name').trim()
  const surname = get('Surname').trim()
  if (!firstName) errors.push('Name is required')
  else if (firstName.length > 60) errors.push('Name is too long')
  if (!surname) errors.push('Surname is required')
  else if (surname.length > 60) errors.push('Surname is too long')

  const kingschat = get('KingsChat Username').trim().replace(/^@+/, '')
  if (!kingschat) errors.push('KingsChat Username is required')
  else if (!/^[^\s@]+$/.test(kingschat) || kingschat.length > 50) errors.push('KingsChat Username cannot contain spaces or an @ inside the name')

  const designationRaw = get('Designation').trim()
  const designation = designationRaw ? matchDesignation(designationRaw) : null
  if (designationRaw && !designation) errors.push(`Designation must be one of: ${DESIGNATIONS.map((d) => d.replace('/', ' or ')).join(', ')}`)

  const title = matchOption(get('Title'), TITLES)
  if (!title) errors.push(`Title must be one of: ${TITLES.join(', ')}`)

  // Spreadsheets often turn the en dash into a hyphen; accept either and store the approved form.
  const ageRange = matchOption(get('Age Range').trim().replace(/\s*[-–—−]\s*/g, '–'), AGE_RANGES)
  if (!ageRange) errors.push(`Age Range must be one of: ${AGE_RANGES.join(', ')}`)

  const phone = get('Phone Number').trim()
  if (!phone) errors.push('Phone Number is required')
  else if (!/^\+?[0-9][0-9\s\-()]{5,18}[0-9]$/.test(phone)) errors.push('Phone Number must be a valid phone number (digits, may start with +)')

  const email = get('Email').trim().toLowerCase()
  if (!email) errors.push('Email is required')
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.push('Email must be a valid email address')

  if (errors.length > 0 || !title || !ageRange || !email) return { errors, data: null }
  return {
    errors,
    data: { first_name: firstName, surname, kingschat_username: kingschat, designation, title, age_range: ageRange, phone, email },
  }
}

export function validateImportRow(fields: Record<(typeof TEMPLATE_HEADERS)[number], string>) {
  return validateRow((header) => fields[header])
}

export function parseImportFile(text: string): ParsedFile {
  const empty = (fileErrors: string[], notices: string[] = []): ParsedFile => ({ fileErrors, notices, rows: [] })
  const records = parseCsv(text)
  if (records.length === 0 || records[0]?.every((cell) => cell.trim() === '')) return empty(['The file is empty.'])

  const headerRow = records[0] ?? []
  const headers = headerRow.map(normaliseHeader)
  const notices: string[] = []
  const index = new Map<string, number>()
  const fileErrors: string[] = []

  for (const required of TEMPLATE_HEADERS) {
    const key = normaliseHeader(required)
    const matches = headers.flatMap((header, i) => (header === key ? [i] : []))
    if (matches.length === 0) fileErrors.push(`Missing column: ${required}`)
    else if (matches.length > 1) fileErrors.push(`Column appears more than once: ${required}`)
    else index.set(key, matches[0] as number)
  }
  if (fileErrors.length > 0) return empty(fileErrors)

  const known = new Set(TEMPLATE_HEADERS.map(normaliseHeader))
  const extras = headers.filter((header) => header !== '' && !known.has(header))
  if (extras.some((header) => /guardian|parent/.test(header))) {
    notices.push('Parent/guardian columns are not part of the zone template. They were ignored and will not be saved.')
  }
  if (extras.some((header) => /^zone( id)?$/.test(header))) {
    notices.push('Zone columns are ignored. Every participant is added to your own zone.')
  }
  const otherExtras = extras.filter((header) => !/guardian|parent/.test(header) && !/^zone( id)?$/.test(header))
  if (otherExtras.length > 0) notices.push(`Unrecognised columns were ignored: ${otherExtras.join(', ')}.`)

  const rows: PreviewRow[] = []
  records.slice(1).forEach((cells, i) => {
    if (cells.every((cell) => cell.trim() === '')) return // blank line
    const get = (header: (typeof TEMPLATE_HEADERS)[number]) => cells[index.get(normaliseHeader(header)) as number] ?? ''
    const { errors, data } = validateRow(get)
    rows.push({ rowNumber: i + 2, cells: TEMPLATE_HEADERS.map((header) => get(header)), errors, data, duplicates: [] })
  })

  if (rows.length === 0) return empty(['The file has a header row but no participants.'], notices)
  if (rows.length > MAX_IMPORT_ROWS) return empty([`An import is limited to ${MAX_IMPORT_ROWS} participants. Split the file and upload it in parts.`], notices)
  return { fileErrors: [], notices, rows }
}

/**
 * Flags potential duplicates by Name + Surname, against participants already in the zone and against
 * earlier rows in the same file. Flagged rows are for human review: they are never rejected automatically.
 */
export function flagDuplicates(rows: PreviewRow[], existing: readonly ExistingParticipant[]): PreviewRow[] {
  const existingByKey = new Map<string, ExistingParticipant[]>()
  for (const person of existing) {
    const key = nameKey(person.first_name, person.surname)
    existingByKey.set(key, [...(existingByKey.get(key) ?? []), person])
  }
  const firstSeen = new Map<string, number>()

  return rows.map((row) => {
    if (!row.data) return row
    const key = nameKey(row.data.first_name, row.data.surname)
    const duplicates: DuplicateMatch[] = []

    const matches = existingByKey.get(key) ?? []
    if (matches.length > 0) {
      const first = matches[0] as ExistingParticipant
      const via = first.registration_source === 'public'
        ? 'registered through the registration link'
        : first.registration_source === 'zone_ui'
          ? 'registered through the website/UI'
          : 'already uploaded'
      duplicates.push({
        kind: 'existing',
        description: `${matches.length === 1 ? 'A participant with this name is' : `${matches.length} participants with this name are`} already in your zone (${via}, ${first.payment_status})`,
      })
    }
    const earlier = firstSeen.get(key)
    if (earlier !== undefined) duplicates.push({ kind: 'file', description: `Same name as row ${earlier} in this file` })
    else firstSeen.set(key, row.rowNumber)

    return { ...row, duplicates }
  })
}
