import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { paths } from '@/app/router/paths'
import { GlassCard } from '@/components/shared/GlassCard'
import { PageContainer } from '@/components/shared/PageContainer'
import { supabase } from '@/lib/supabase'

export default function AdminDashboardPage() {
  const summary = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => {
      const count = () => supabase.from('registrations').select('id', { count: 'exact', head: true }).eq('registration_status', 'registered')
      const [delegates, paid, unpaid, zones] = await Promise.all([
        count(),
        count().eq('payment_status', 'paid'),
        count().eq('payment_status', 'unpaid'),
        supabase.from('zones').select('id', { count: 'exact', head: true }),
      ])
      for (const result of [delegates, paid, unpaid, zones]) if (result.error) throw result.error
      return {
        delegates: delegates.count ?? 0,
        paid: paid.count ?? 0,
        unpaid: unpaid.count ?? 0,
        zones: zones.count ?? 0,
      }
    },
  })

  const cards = [
    { label: 'Delegates', value: summary.data?.delegates },
    { label: 'Paid', value: summary.data?.paid },
    { label: 'Unpaid', value: summary.data?.unpaid },
    { label: 'Zones', value: summary.data?.zones },
  ]
  const navigation = [
    { to: paths.admin.delegates, title: 'Delegates', description: 'Search and manage registrations.' },
    { to: paths.admin.books, title: 'Books & Publications', description: 'Generate delegate books and exports.' },
    { to: paths.admin.zones, title: 'Zones', description: 'Manage zone staff and assignments.' },
    { to: paths.admin.payments, title: 'Payments', description: 'Review and confirm delegate payments.' },
    { to: paths.admin.imports, title: 'Imports', description: 'Review bulk registration imports.' },
    { to: paths.admin.exports, title: 'Exports', description: 'Access registration and payment exports.' },
  ]

  return (
    <PageContainer className="grid gap-8 py-10">
      <header>
        <h1 className="text-3xl font-bold">HQ Dashboard</h1>
        <p className="mt-2 text-muted-foreground">ITYPLC 2027 registration and zone management overview.</p>
      </header>
      {summary.isError ? (
        <p role="alert" className="text-destructive">
          Dashboard statistics could not be loaded.{' '}
          <button type="button" className="font-semibold underline" onClick={() => void summary.refetch()}>Try again</button>
        </p>
      ) : (
        <dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((card) => (
            <GlassCard key={card.label}>
              <dt className="text-sm text-muted-foreground">{card.label}</dt>
              <dd className="mt-1 font-display text-4xl font-bold">{summary.isPending ? '…' : card.value}</dd>
            </GlassCard>
          ))}
        </dl>
      )}
      <section>
        <h2 className="mb-4 text-xl font-bold">Administration</h2>
        <nav aria-label="HQ dashboard navigation" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {navigation.map((item) => (
            <Link key={item.to} to={item.to} className="rounded-2xl border border-border bg-white/60 p-5 hover:bg-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              <h3 className="font-semibold">{item.title}</h3>
              <p className="mt-1 text-sm text-muted-foreground">{item.description}</p>
            </Link>
          ))}
        </nav>
      </section>
    </PageContainer>
  )
}
