import { matchPath } from 'react-router-dom'

import type { PortalNavItem } from './PortalSidebar'

/** Whether a nav item matches the current URL (respects `end` for index routes like the dashboard). */
export function isNavItemActive(item: PortalNavItem, pathname: string) {
  return matchPath({ path: item.to, end: item.end ?? false }, pathname) !== null
}