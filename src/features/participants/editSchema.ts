import { z } from 'zod'
import { AGE_RANGES, DESIGNATIONS, TITLES } from '@/types/domain'

const required = (label: string) => z.string().trim().min(1, `${label} is required`)
const oneOf = (label: string, options: readonly string[]) => z.string().refine((value) => options.includes(value), `Select the ${label}`)

// Same rules as the public registration form for the fields HQ may correct.
export const participantEditSchema = z.object({
  firstName: required('Name').max(60, 'Name is too long'),
  surname: required('Surname').max(60, 'Surname is too long'),
  kingschatUsername: required('KingsChat Username')
    .max(51, 'KingsChat Username is too long')
    .regex(/^@?[^\s@]+$/, 'KingsChat Username cannot contain spaces or an @ inside the name'),
  designation: oneOf('designation', DESIGNATIONS),
  title: oneOf('title', TITLES),
  ageRange: oneOf('age range', AGE_RANGES),
})

export type ParticipantEditValues = z.input<typeof participantEditSchema>
