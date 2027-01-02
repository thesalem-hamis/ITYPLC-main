import type { Designation } from '@/types/domain'

export const DESIGNATION_FEES = {
  'Zonal Manager': 25,
  'Group Pastor': 20,
  'Teens Church Pastor': 20,
  'Youth Church Pastor': 20,
  'Loveworld Graduate Regional Coordinator': 25,
  'Loveworld Graduate Zonal Coordinator': 25,
  'Loveworld Graduate Group Coordinator': 10,
  'Loveworld Graduate Church Coordinator': 10,
  'Loveworld Graduate Network Leader': 5,
  'Love World Graduate Network Coordinator/Leader': 25,
  'Inner City Missions for Youth Coordinator/Leader': 25,
  'Teens Church Coordinator': 20,
  'Youth Church Coordinator': 20,
  'TeeVo Club President': 10,
  'TeeVo Club Leader/Executive': 10,
  'Royalties Fellowship Leader': 10,
  'Cell Leader': 10,
  'Nominated Delegate': 5,
} satisfies Record<Designation, number>

export function feeForDesignation(designation: string | null): number | undefined {
  return Object.entries(DESIGNATION_FEES).find(([key]) => key === designation)?.[1]
}
