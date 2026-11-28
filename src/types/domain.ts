import type { Database } from './database'

type Tables = Database['public']['Tables']
type Enums = Database['public']['Enums']

export type Zone = Tables['zones']['Row']
export type Profile = Tables['user_profiles']['Row']
export type Registration = Tables['registrations']['Row']
export type NewRegistration = Tables['registrations']['Insert']
export type AuditLog = Tables['audit_logs']['Row']

export type AppRole = Enums['app_role']
export type RegistrationStatus = Enums['registration_status']
export type PaymentStatus = Enums['payment_status']
export type RegistrationSource = Enums['registration_source']

// Approved option lists. These mirror the CHECK constraints / validation.
// Do not rename, merge or reorder without approval. The zone list is NOT
// duplicated here: the `zones` table is the single source of truth and is
// loaded from Supabase.
export const DESIGNATIONS = [
  'Bro',
  'Sis',
  'Pastor',
  'Teens Coordinator',
  'Youth Pastor',
  'Tevoo Club Leader',
] as const
export type Designation = (typeof DESIGNATIONS)[number]

export const TITLES = ['Bro', 'Sis'] as const
export type Title = (typeof TITLES)[number]

export const AGE_RANGES = ['13–18', '19–25', '26–35'] as const
export type AgeRange = (typeof AGE_RANGES)[number]