import { Link } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { PageContainer } from '@/components/shared/PageContainer'
import { ZoneSummary } from '@/features/dashboard/ZoneSummary'

const links = [
  { to: paths.zone.bulkUpload, label: 'Upload participants' },
  { to: paths.zone.participants, label: 'View participants' },
  { to: paths.zone.payments, label: 'Confirm payments' },
]

export default function ZoneDashboardPage() {
  return (
    <PageContainer className="grid gap-8 py-10">
      <h1 className="text-3xl font-bold">Zone dashboard</h1>
      <ZoneSummary />
      <nav aria-label="Quick links" className="flex flex-wrap gap-3">
        {links.map((link) => (
          <Link key={link.to} to={link.to} className="rounded-full border border-border bg-white/60 px-5 py-2.5 text-sm font-semibold hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            {link.label}
          </Link>
        ))}
      </nav>
    </PageContainer>
  )
}