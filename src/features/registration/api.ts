// import { isSupabaseConfigured, supabase } from '@/lib/supabase'
// import type { NewRegistration, Zone } from '@/types/domain'
// import { parseWorkshopInterests, type RegistrationFormValues } from './schema'

// export async function fetchZones(): Promise<Pick<Zone, 'id' | 'name'>[]> {
//   const { data, error } = await supabase.from('zones').select('id, name').order('name')
//   if (error) throw error
//   return data
// }

// // The browser only ever creates online, unpaid, anonymous registrations; the database
// // policy enforces the same thing, so these fields cannot be changed by tampering.
// export function toNewRegistration(values: RegistrationFormValues): NewRegistration {
//   return {
//     first_name: values.firstName.trim(),
//     surname: values.surname.trim(),
//     email: values.email.trim(),
//     phone: values.phone.trim(),
//     kingschat_username: values.kingschatUsername.trim().replace(/^@+/, ''),
//     country: values.country.trim(),
//     zone_id: Number(values.zoneId),
//     church_branch: values.churchBranch.trim(),
//     designation: values.designation,
//     title: values.title,
//     age_range: values.ageRange,
//     workshop_interests: parseWorkshopInterests(values.workshopInterests),
//     guardian_email: values.guardianEmail.trim(),
//     guardian_phone: values.guardianPhone.trim(),
//     consent_acknowledged: values.consent,
//     source: 'online',
//     payment_status: 'unpaid',
//     created_by: null,
//   }
// }

// export class RegistrationSubmitError extends Error {
//   readonly kind: 'not-configured' | 'rejected' | 'network' | 'unknown'

//   constructor(kind: RegistrationSubmitError['kind']) {
//     super(kind)
//     this.kind = kind
//   }
// }

// export async function submitRegistration(values: RegistrationFormValues): Promise<void> {
//   if (!isSupabaseConfigured) throw new RegistrationSubmitError('not-configured')

//   // No .select(): the public cannot read registrations back, only create them.
//   const { error } = await supabase.from('registrations').insert(toNewRegistration(values))
//   if (!error) return

//   if (error.code === '23514' || error.code === '23502' || error.code === '22P02' || error.code === '42501') {
//     throw new RegistrationSubmitError('rejected')
//   }
//   if (!error.code) throw new RegistrationSubmitError('network')
//   throw new RegistrationSubmitError('unknown')
// }

// export function submitErrorMessage(error: unknown): string {
//   const kind = error instanceof RegistrationSubmitError ? error.kind : 'unknown'
//   switch (kind) {
//     case 'not-configured':
//       return 'Registration is not available right now. Please try again later.'
//     case 'rejected':
//       return 'Some of your details were not accepted. Please check the form and try again.'
//     case 'network':
//       return 'We could not reach the server. Check your connection and try again.'
//     default:
//       return 'Something went wrong and your registration was not saved. Please try again.'
//   }
// }



import { isSupabaseConfigured, supabase } from '@/lib/supabase'
import type { NewRegistration, Zone } from '@/types/domain'
import type { RegistrationFormValues } from './schema'

export async function fetchZones(): Promise<Pick<Zone, 'id' | 'name'>[]> {
  const { data, error } = await supabase
    .from('zones')
    .select('id, name')
    .order('name')

  if (error) throw error

  return data
}

// The browser only creates online, unpaid, anonymous registrations.
// The database policy enforces the same restrictions.
export function toNewRegistration(
  values: RegistrationFormValues,
): NewRegistration {
  return {
    first_name: values.firstName.trim(),
    surname: values.surname.trim(),
    email: values.email.trim(),
    phone: values.phone.trim(),

    kingschat_username: values.kingschatUsername
      .trim()
      .replace(/^@+/, ''),

    country: values.country.trim(),
    zone_id: Number(values.zoneId),

    // Temporarily disabled on the registration form.
    // Retained as empty values for database compatibility.
    church_branch: '',

    designation: values.designation,
    title: values.title,
    age_range: values.ageRange,

    // Temporarily disabled on the registration form.
    // Retained as an empty array for database compatibility.
    workshop_interests: [],

    guardian_email: values.guardianEmail?.trim() ?? '',
    guardian_phone: values.guardianPhone?.trim() ?? '',

    consent_acknowledged: values.consent,

    source: 'online',
    payment_status: 'unpaid',
    created_by: null,
  }
}

export class RegistrationSubmitError extends Error {
  readonly kind: 'not-configured' | 'rejected' | 'network' | 'unknown'

  constructor(kind: RegistrationSubmitError['kind']) {
    super(kind)
    this.kind = kind
  }
}

export async function submitRegistration(
  values: RegistrationFormValues,
): Promise<void> {
  if (!isSupabaseConfigured) {
    throw new RegistrationSubmitError('not-configured')
  }

  // No .select(): the public cannot read registrations back, only create them.
  const { error } = await supabase
    .from('registrations')
    .insert(toNewRegistration(values))

  if (!error) return

  if (
    error.code === '23514' ||
    error.code === '23502' ||
    error.code === '22P02' ||
    error.code === '42501'
  ) {
    throw new RegistrationSubmitError('rejected')
  }

  if (!error.code) {
    throw new RegistrationSubmitError('network')
  }

  throw new RegistrationSubmitError('unknown')
}

export function submitErrorMessage(error: unknown): string {
  const kind =
    error instanceof RegistrationSubmitError ? error.kind : 'unknown'

  switch (kind) {
    case 'not-configured':
      return 'Registration is not available right now. Please try again later.'

    case 'rejected':
      return 'Some of your details were not accepted. Please check the form and try again.'

    case 'network':
      return 'We could not reach the server. Check your connection and try again.'

    default:
      return 'Something went wrong and your registration was not saved. Please try again.'
  }
}
