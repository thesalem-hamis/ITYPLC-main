import { PageContainer } from '@/components/shared/PageContainer'
import { BulkUploadPanel } from '@/features/imports/BulkUploadPanel'

export default function ZoneBulkUploadPage() {
  return (
    <PageContainer className="grid gap-6 py-10">
      <h1 className="text-3xl font-bold">Bulk upload</h1>
      <BulkUploadPanel />
    </PageContainer>
  )
}
