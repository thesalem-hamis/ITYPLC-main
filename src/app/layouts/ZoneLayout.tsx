import { Outlet } from 'react-router-dom'
import { NavItem } from '@/components/shared/NavItems'
import { paths } from '@/app/router/paths'

const navItems = [
  { to: paths.zone.root, label: 'Dashboard', end: true },
  { to: paths.zone.participants, label: 'Participants' },
  { to: paths.zone.bulkUpload, label: 'Bulk Upload' },
  { to: paths.zone.payments, label: 'Payments' },
]

// Navigation placeholders only. Auth and zone scoping arrive in Phase 4.
export function ZoneLayout() {
  return (
    <div className="flex min-h-svh flex-col md:flex-row">
      <aside className="border-b bg-muted/40 p-4 md:w-56 md:border-r md:border-b-0">
        <p className="mb-4 font-semibold">ITYPLC Zone Portal</p>
        <nav aria-label="Zone administration" className="flex flex-wrap gap-1 md:flex-col">
          {navItems.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}
        </nav>
      </aside>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}