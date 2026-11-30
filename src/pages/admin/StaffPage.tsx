import { PageContainer } from '@/components/shared/PageContainer'
import { ProvisionStaffForm } from '@/features/staff/ProvisionStaffForm'
import { StaffList } from '@/features/staff/StaffList'

export default function StaffPage() {
  return (
    <PageContainer className="grid gap-8 py-10">
      <h1 className="text-2xl font-semibold tracking-tight">Staff</h1>
      <ProvisionStaffForm />
      <StaffList />
    </PageContainer>
  )
}