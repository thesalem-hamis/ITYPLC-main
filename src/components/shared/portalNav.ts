// import { matchPath } from 'react-router-dom'

// import type { PortalNavItem } from './PortalSidebar'

// /** Whether a nav item matches the current URL (respects `end` for index routes like the dashboard). */
// export function isNavItemActive(item: PortalNavItem, pathname: string) {
//   return matchPath({ path: item.to, end: item.end ?? false }, pathname) !== null
// }


import type { LucideIcon } from 'lucide-react'
import { matchPath } from 'react-router-dom'

import { BLUE, PINK } from '@/features/auth/authStyles'

export type PortalTone = 'pink' | 'blue'

export const toneColor: Record<PortalTone, string> = { pink: PINK, blue: BLUE }

export interface PortalNavItem {
  to: string
  label: string
  /** Shorter label for the phone tab bar, where space is tight */
  shortLabel?: string
  icon: LucideIcon
  end?: boolean
}

export interface PortalNavGroup {
  label: string
  items: PortalNavItem[]
}

/** Whether a nav item matches the current URL (respects `end` for index routes like the dashboard). */
export function isNavItemActive(item: PortalNavItem, pathname: string) {
  return matchPath({ path: item.to, end: item.end ?? false }, pathname) !== null
}
