import { AGE_RANGES, TITLES } from '@/types/domain'
import { toCsv } from './csv'
import { TEMPLATE_HEADERS } from './validate'

export type TemplateHeader = (typeof TEMPLATE_HEADERS)[number]

/** For each template field, the index of the file column that feeds it (null = not chosen yet). */
export type Mapping = Record<TemplateHeader, number | null>

export interface FieldInfo {
  header: TemplateHeader
  label: string
  hint: string
  /** Header spellings we recognise automatically, with spaces and punctuation removed */
  aliases: string[]
}

export const FIELDS: readonly FieldInfo[] = [
  { header: 'Name', label: 'First name', hint: 'Their given name', aliases: ['name', 'firstname', 'first', 'givenname', 'forename'] },
  { header: 'Surname', label: 'Surname', hint: 'Their family name', aliases: ['surname', 'lastname', 'last', 'familyname'] },
  {
    header: 'KingsChat Username',
    label: 'KingsChat username',
    hint: 'No spaces. A leading @ is removed',
    aliases: ['kingschatusername', 'kingschat', 'kingschathandle', 'kingschatid', 'kcusername', 'username'],
  },
  { header: 'Designation', label: 'Designation', hint: 'Must be one of the approved designations', aliases: ['designation', 'role', 'position'] },
  { header: 'Title', label: 'Title', hint: `One of: ${TITLES.join(', ')}`, aliases: ['title', 'salutation'] },
  { header: 'Age Range', label: 'Age range', hint: `One of: ${AGE_RANGES.join(', ')}`, aliases: ['agerange', 'agegroup', 'age'] },
  { header: 'Payment Status', label: 'Paid?', hint: 'Yes or No', aliases: ['paymentstatus', 'payment', 'paid', 'haspaid'] },
]

const squash = (value: string) => value.replace(/^\uFEFF/, '').toLowerCase().replace(/[^a-z0-9]/g, '')

export const emptyMapping = (): Mapping => ({
  Name: null,
  Surname: null,
  'KingsChat Username': null,
  Designation: null,
  Title: null,
  'Age Range': null,
  'Payment Status': null,
})

/** Guesses which file column belongs to which field. A column is never given to two fields. */
export function autoMatch(headers: readonly string[]): Mapping {
  const squashed = headers.map(squash)
  const taken = new Set<number>()
  const mapping = emptyMapping()
  for (const field of FIELDS) {
    for (const alias of field.aliases) {
      const index = squashed.findIndex((header, i) => header === alias && !taken.has(i))
      if (index !== -1) {
        mapping[field.header] = index
        taken.add(index)
        break
      }
    }
  }
  return mapping
}

export const mappingComplete = (mapping: Mapping) => FIELDS.every((field) => mapping[field.header] !== null)

/** Names for the dropdown. Blank or repeated headings get a column number so they can be told apart. */
export function columnLabels(headers: readonly string[]): string[] {
  const clean = headers.map((header) => header.replace(/^\uFEFF/, '').trim())
  return clean.map((header, i) => {
    if (header === '') return `Column ${i + 1} (no heading)`
    const repeated = clean.filter((other) => other.toLowerCase() === header.toLowerCase()).length > 1
    return repeated ? `${header} (column ${i + 1})` : header
  })
}

/** The first non-empty value in a column, shown as "e.g. …" so people can check the match. */
export function sampleValue(rows: readonly string[][], column: number): string {
  for (const row of rows) {
    const value = (row[column] ?? '').trim()
    if (value) return value
  }
  return ''
}

/**
 * Rewrites the file with the approved template headings, in the approved order, taking each value from
 * the column the person matched. Row order is kept, so row numbers still line up with their spreadsheet.
 * The existing validator then checks it exactly as it checks a template file.
 */
export function remapToTemplate(rows: readonly string[][], mapping: Mapping): string {
  return toCsv([
    [...TEMPLATE_HEADERS],
    ...rows.map((cells) =>
      TEMPLATE_HEADERS.map((header) => {
        const column = mapping[header]
        return column === null ? '' : (cells[column] ?? '')
      }),
    ),
  ])
}

/** Tells the person about columns that were left out, the same way the template check always has. */
export function ignoredColumnNotices(headers: readonly string[], mapping: Mapping): string[] {
  const used = new Set(Object.values(mapping).filter((value): value is number => value !== null))
  const unused = headers
    .map((header, i) => ({ text: header.replace(/^\uFEFF/, '').trim(), i }))
    .filter(({ text, i }) => text !== '' && !used.has(i))
    .map(({ text }) => text)

  const notices: string[] = []
  if (unused.some((header) => /guardian|parent/i.test(header))) {
    notices.push('Parent/guardian columns are not part of the zone template. They were ignored and will not be saved.')
  }
  if (unused.some((header) => /^zone( id)?$/i.test(header))) {
    notices.push('Zone columns are ignored. Every delegate is added to your own zone.')
  }
  const others = unused.filter((header) => !/guardian|parent/i.test(header) && !/^zone( id)?$/i.test(header))
  if (others.length > 0) notices.push(`Columns you did not match were ignored: ${others.join(', ')}.`)
  return notices
}