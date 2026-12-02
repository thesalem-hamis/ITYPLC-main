import { Outlet } from 'react-router-dom'
import { NavItem } from '@/components/shared/NavItems'
import { UserMenu } from '@/components/shared/UserMenu'
import { paths } from '@/app/router/paths'
import { useRegistrationRealtime } from '@/features/dashboard/useRegistrationRealtime'

const navItems = [
  { to: paths.admin.root, label: 'Dashboard', end: true },
  { to: paths.admin.delegates, label: 'Delegates' },
  { to: paths.admin.books, label: 'Books & Publications' },
  { to: paths.admin.zones, label: 'Zones' },
  { to: paths.admin.payments, label: 'Payments' },
  { to: paths.admin.imports, label: 'Imports' },
  { to: paths.admin.exports, label: 'Exports' },
]

export function AdminLayout() {
  useRegistrationRealtime()

  return (
    <div className="flex min-h-svh flex-col md:flex-row">
      <aside className="flex flex-col border-b bg-muted/40 p-4 md:w-60 md:border-r md:border-b-0">
        <div className="flex items-center justify-between gap-2 md:block">
          <p className="mb-4 font-semibold">ITPLC HQ</p>
          <div className="md:hidden">
            <UserMenu />
          </div>
        </div>
        <nav aria-label="HQ administration" className="flex flex-wrap gap-1 md:flex-col">
          {navItems.map((item) => (
            <NavItem key={item.to} {...item} />
          ))}
        </nav>
        <div className="mt-auto hidden md:block">
          <UserMenu />
        </div>
      </aside>
      <main className="flex-1">
        <Outlet />
      </main>
    </div>
  )
}