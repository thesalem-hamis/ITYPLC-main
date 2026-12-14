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
  { header: 'Surname', label: 'Surname', hint: 'Their family name', aliases: ['surname', 'lastname', 'last', 'familyname'] },
  { header: 'Name', label: 'First name', hint: 'Their given name', aliases: ['name', 'firstname', 'first', 'givenname', 'forename'] },
  { header: 'Title', label: 'Title', hint: `One of: ${TITLES.join(', ')}`, aliases: ['title', 'salutation'] },
  { header: 'Designation', label: 'Designation', hint: 'Must be one of the approved designations', aliases: ['designation', 'role', 'position'] },
  {
    header: 'KingsChat Username',
    label: 'KingsChat username',
    hint: 'No spaces. A leading @ is removed',
    aliases: ['kingschatusername', 'kingschat', 'kingschathandle', 'kingschatid', 'kcusername', 'username'],
  },
  { header: 'Phone Number', label: 'Phone number', hint: 'Digits, may start with + country code', aliases: ['phonenumber', 'phone', 'phoneno', 'mobile', 'mobilenumber', 'telephone', 'tel', 'contactnumber'] },
  { header: 'Email', label: 'Email address', hint: 'Required for KingsPass delivery', aliases: ['email', 'emailaddress', 'electronicmail', 'e-mail', 'mail'] },
  { header: 'Age Range', label: 'Age range', hint: `One of: ${AGE_RANGES.join(', ')}`, aliases: ['agerange', 'agegroup', 'age'] },
]

const squash = (value: string) => value.replace(/^\uFEFF/, '').toLowerCase().replace(/[^a-z0-9]/g, '')

export const emptyMapping = (): Mapping => ({
  Surname: null,
  Name: null,
  Title: null,
  Designation: null,
  'KingsChat Username': null,
  'Phone Number': null,
  Email: null,
  'Age Range': null,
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
  if (unused.some((header) => /payment|paid/i.test(header))) {
    notices.push('Payment status is not part of the template. Imported delegates always start unpaid.')
  }
  const others = unused.filter((header) => !/guardian|parent/i.test(header) && !/^zone( id)?$/i.test(header) && !/payment|paid/i.test(header))
  if (others.length > 0) notices.push(`Columns you did not match were ignored: ${others.join(', ')}.`)
  return notices
}