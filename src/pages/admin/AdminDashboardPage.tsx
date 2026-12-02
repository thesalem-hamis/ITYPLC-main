import { PageContainer } from '@/components/shared/PageContainer'
import { HqDashboard } from '@/features/dashboard/HqDashboard'

export default function AdminDashboardPage() {
  return (
    <PageContainer className="grid gap-6 py-10">
      <h1 className="text-3xl font-bold">HQ dashboard</h1>
      <HqDashboard />
    </PageContainer>
  )
}
