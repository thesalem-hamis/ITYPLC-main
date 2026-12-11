// import { Outlet } from 'react-router-dom'
// import { CreditCard, FileInput, FileOutput, FileSpreadsheet, KeyRound, LayoutDashboard, MapPinned, Users } from 'lucide-react'

// import { PortalSidebar, type PortalNavItem } from '@/components/shared/PortalSidebar'
// import { paths } from '@/app/router/paths'
// import { useRegistrationRealtime } from '@/features/dashboard/useRegistrationRealtime'

// const navItems: PortalNavItem[] = [
//   { to: paths.admin.root, label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, end: true },
//   { to: paths.admin.delegates, label: 'Delegates', icon: Users },
//   { to: paths.admin.zones, label: 'Zones', icon: MapPinned },
//   { to: paths.admin.payments, label: 'Payments', icon: CreditCard },
//   { to: paths.admin.imports, label: 'Imports', icon: FileInput },
//   { to: paths.admin.exports, label: 'Exports', icon: FileOutput },
//   { to: paths.admin.kingspass, label: 'KingsPass Export', shortLabel: 'KingsPass', icon: FileSpreadsheet },
//   { to: paths.admin.toolsPass, label: 'Kings Pass Activation', shortLabel: 'Kings Pass', icon: KeyRound },
// ]

// export function AdminLayout() {
//   useRegistrationRealtime()

//   return (
//     <div className="flex min-h-svh flex-col md:flex-row">
//       <PortalSidebar
//         tone="blue"
//         title="ITYPLC HQ"
//         subtitle="HQ administration"
//         ariaLabel="HQ administration"
//         items={navItems}
//       />
//       {/* Bottom padding keeps content clear of the attached tab bar on phones */}
//       <main className="min-w-0 flex-1 pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">
//         <Outlet />
//       </main>
//     </div>
//   )
// }

import { CreditCard, FileInput, FileSpreadsheet, KeyRound, LayoutDashboard, MapPinned, Target, Users } from 'lucide-react'

import { paths } from '@/app/router/paths'
import type { PortalNavGroup } from '@/components/shared/portalNav'
import { PortalShell } from '@/components/shared/PortalShell'
import { useRegistrationRealtime } from '@/features/dashboard/useRegistrationRealtime'

// The order matters on phones: the first four links get their own tab, the rest go under "More"
const groups: PortalNavGroup[] = [
  {
    label: 'General',
    items: [{ to: paths.admin.root, label: 'Dashboard', shortLabel: 'Home', icon: LayoutDashboard, end: true }],
  },
  {
    label: 'Manage',
    items: [
      { to: paths.admin.delegates, label: 'Delegates', icon: Users },
      { to: paths.admin.zones, label: 'Zones', icon: MapPinned },
      { to: paths.admin.payments, label: 'Payments', icon: CreditCard },
      { to: paths.admin.delegateTargets, label: 'Delegate Targets', icon: Target },
    ],
  },
  {
    label: 'Data',
    items: [
      { to: paths.admin.imports, label: 'Imports & Exports', icon: FileInput },
      { to: paths.admin.kingspass, label: 'KingsPass Export', shortLabel: 'KingsPass', icon: FileSpreadsheet },
      { to: paths.admin.toolsPass, label: 'Kings Pass Activation', shortLabel: 'Kings Pass', icon: KeyRound },
    ],
  },
]

export function AdminLayout() {
  useRegistrationRealtime()

  return (
    <PortalShell
      tone="blue"
      title="ITYPLC HQ"
      subtitle="HQ administration"
      home={{ label: 'HQ', to: paths.admin.root }}
      groups={groups}
    />
  )
}
