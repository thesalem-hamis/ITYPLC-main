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
  'Zonal Manager',
  'Group Pastor',
  'Teens Church Pastor',
  'Youth Church Pastor',
  'Love World Graduate Network Coordinator/Leader',
  'Inner City Missions for Youth Coordinator/Leader',
  'Teens Church Coordinator',
  'Youth Church Coordinator',
  'TeeVo Club President',
  'TeeVo Club Leader/Executive',
  'Royalties Fellowship Leader',
  'Cell Leader',
  'Nominated Delegate',
  'Loveworld Graduate Regional Coordinator',
  'Loveworld Graduate Zonal Coordinator',
  'Loveworld Graduate Group Coordinator',
  'Loveworld Graduate Church Coordinator',
  'Loveworld Graduate Network Leader',
] as const
export type Designation = (typeof DESIGNATIONS)[number]

export const TITLES = ['Brother', 'Sister', 'Pastor', 'Deacon', 'Deaconess'] as const
export type Title = (typeof TITLES)[number]

export const AGE_RANGES = ['13–18', '19–25', '26–35', '36–above'] as const
export type AgeRange = (typeof AGE_RANGES)[number]