// Same rules as the online form, minus email and KingsChat username.
import { z } from 'zod'
import { AGE_RANGES, DESIGNATIONS, TITLES } from '@/types/domain'

const required = (label: string) =>
  z.string().trim().min(1, `${label} is required`)

const email = (label: string) =>
  required(label)
    .max(254, `${label} is too long`)
    .pipe(z.email(`Enter a valid ${label.toLowerCase()}`))

const phone = (label: string) =>
  required(label)
    .max(25, `${label} is too long`)
    .regex(
      /^\+?[0-9 ()\-.]+$/,
      `${label} can only contain digits, spaces and + ( ) - .`,
    )
    .refine((value) => {
      const digits = value.replace(/\D/g, '').length
      return digits >= 7 && digits <= 15
    }, `Enter a valid ${label.toLowerCase()} with 7 to 15 digits`)

const oneOf = (label: string, options: readonly string[]) =>
  z.string().refine(
    (value) => options.includes(value),
    `Select your ${label}`,
  )

// Parent/guardian details and consent apply only to ages 13–18.
export function requiresGuardianDetails(ageRange: string): boolean {
  const numbers = ageRange.match(/\d+/g)

  return numbers?.[0] === '13' && numbers?.[1] === '18'
}

export const offlineRegistrationSchema = z
  .object({
    firstName: required('Name').max(60, 'Name is too long'),

    surname: required('Surname').max(60, 'Surname is too long'),

    phone: phone('Phone number'),

    country: required('Country').max(80, 'Country is too long'),

    zoneId: z
      .string()
      .regex(
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
        'Select your zone',
      ),

    designation: oneOf('designation', DESIGNATIONS),

    title: oneOf('title', TITLES),

    ageRange: oneOf('age range', AGE_RANGES),

    guardianEmail: z.string().optional(),

    guardianPhone: z.string().optional(),

    consent: z.boolean(),

    // Honeypot: real people never see or fill this field.
    website: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (!requiresGuardianDetails(values.ageRange)) return

    // Parent/guardian email is required for ages 13–18.
    const guardianEmail = email('Parent or guardian email').safeParse(
      values.guardianEmail ?? '',
    )

    if (!guardianEmail.success) {
      ctx.addIssue({
        code: 'custom',
        path: ['guardianEmail'],
        message:
          guardianEmail.error.issues[0]?.message ??
          'Enter a valid parent or guardian email',
      })
    }

    // Parent/guardian phone is required for ages 13–18.
    const guardianPhone = phone('Parent or guardian phone number').safeParse(
      values.guardianPhone ?? '',
    )

    if (!guardianPhone.success) {
      ctx.addIssue({
        code: 'custom',
        path: ['guardianPhone'],
        message:
          guardianPhone.error.issues[0]?.message ??
          'Enter a valid parent or guardian phone number',
      })
    }

    // Consent is required for ages 13–18.
    if (!values.consent) {
      ctx.addIssue({
        code: 'custom',
        path: ['consent'],
        message: 'You must confirm this to register',
      })
    }
  })

export type OfflineRegistrationValues = z.input<typeof offlineRegistrationSchema>

