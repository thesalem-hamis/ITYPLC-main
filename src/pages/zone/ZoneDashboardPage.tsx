import { Link } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { PageContainer } from '@/components/shared/PageContainer'
import { ZoneSummary } from '@/features/dashboard/ZoneSummary'

const links = [
  { to: paths.zone.addDelegate, label: 'Add Delegate' },
  { to: paths.zone.bulkUpload, label: 'Bulk Upload' },
  { to: paths.zone.delegates, label: 'View Delegates' },
  { to: paths.zone.payments, label: 'Manage Payments' },
]

export default function ZoneDashboardPage() {
  return (
    <PageContainer className="grid gap-8 py-10">
      <header>
        <h1 className="text-3xl font-bold">Welcome, Esteemed Zonal Manager!</h1>
        <p className="mt-3 max-w-3xl leading-7 text-muted-foreground">
          This is your zone management dashboard for ITYPLC 2027. Here, you can monitor registrations, track payment statuses, manage delegates, and access all the tools you need to coordinate your zone effectively.
        </p>
      </header>
      <ZoneSummary />
      <section>
        <h2 className="mb-4 text-xl font-bold">Quick Actions</h2>
        <nav aria-label="Quick actions" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {links.map((link) => (
          <Link key={link.to} to={link.to} className="rounded-2xl border border-border bg-white/60 px-5 py-4 text-sm font-semibold hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            {link.label}
          </Link>
        ))}
        </nav>
      </section>
    </PageContainer>
  )
}