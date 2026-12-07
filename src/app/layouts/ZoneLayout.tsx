// import type { CSSProperties } from 'react'
// import { Outlet, useLocation } from 'react-router-dom'
// import { CreditCard, LayoutDashboard, Upload, Users } from 'lucide-react'

// import { PortalSidebar, type PortalNavItem } from '@/components/shared/PortalSidebar'
// import { paths } from '@/app/router/paths'
// import { useRegistrationRealtime } from '@/features/dashboard/useRegistrationRealtime'

// const navItems: PortalNavItem[] = [
//   { to: paths.zone.root, label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, end: true },
//   { to: paths.zone.delegates, label: 'Delegates', icon: Users },
//   { to: paths.zone.bulkUpload, label: 'Bulk Upload', shortLabel: 'Upload', icon: Upload },
//   { to: paths.zone.payments, label: 'Payments', icon: CreditCard },
// ]

// /**
//  * The zone portal is always plain white, even if the site theme is set to dark.
//  * Scoping the light tokens to this wrapper leaves index.css untouched: everything
//  * inside (cards, borders, the sidebar's active tab) reads these values instead.
//  */
// const lightTokens = {
//   colorScheme: 'light',
//   '--background': '#ffffff',
//   '--foreground': '#14172b',
//   '--card': '#ffffff',
//   '--card-foreground': '#14172b',
//   '--popover': '#ffffff',
//   '--popover-foreground': '#14172b',
//   '--secondary': '#f1f3f9',
//   '--secondary-foreground': '#14172b',
//   '--muted': '#f1f3f9',
//   '--muted-foreground': '#565b78',
//   '--accent': 'rgb(51 64 245 / 0.08)',
//   '--accent-foreground': '#14172b',
//   '--border': 'rgb(20 23 43 / 0.1)',
//   '--input': 'rgb(20 23 43 / 0.15)',
// } as CSSProperties

// export function ZoneLayout() {
//   useRegistrationRealtime()
//   const { pathname } = useLocation()

//   return (
//     <div className="flex min-h-svh flex-col bg-white text-foreground md:flex-row" style={lightTokens}>
//       <PortalSidebar
//         tone="pink"
//         title="ITYPLC Zone Portal"
//         subtitle="Zone administration"
//         ariaLabel="Zone administration"
//         items={navItems}
//       />
//       {/* Bottom padding keeps content clear of the attached tab bar on phones */}
//       <main className="min-w-0 flex-1 overflow-x-clip pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">
//         {/* Keyed by route so each page eases in when you move between links */}
//         <div key={pathname} className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300 motion-reduce:animate-none">
//           <Outlet />
//         </div>
//       </main>
//     </div>
//   )
// }

import { CreditCard, LayoutDashboard, Upload, Users } from 'lucide-react'

import { paths } from '@/app/router/paths'
import type { PortalNavGroup } from '@/components/shared/portalNav'
import { PortalShell } from '@/components/shared/PortalShell'
import { useRegistrationRealtime } from '@/features/dashboard/useRegistrationRealtime'

const groups: PortalNavGroup[] = [
  {
    label: 'General',
    items: [{ to: paths.zone.root, label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Manage',
    items: [
      { to: paths.zone.delegates, label: 'Delegates', icon: Users },
      { to: paths.zone.bulkUpload, label: 'Bulk Upload', shortLabel: 'Upload', icon: Upload },
      { to: paths.zone.payments, label: 'Payments', icon: CreditCard },
    ],
  },
]

const extraTitles = { [paths.zone.addDelegate]: 'Add Delegate', [paths.zone.books]: 'Books' }

export function ZoneLayout() {
  useRegistrationRealtime()

  return (
    <PortalShell
      tone="pink"
      title="ITYPLC Zone Portal"
      subtitle="Zone administration"
      home={{ label: 'Zone Portal', to: paths.zone.root }}
      groups={groups}
      extraTitles={extraTitles}
      forceLight
    />
  )
}
