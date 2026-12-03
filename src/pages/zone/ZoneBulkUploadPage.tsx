// import { PageContainer } from '@/components/shared/PageContainer'
// import { BulkUploadPanel } from '@/features/imports/BulkUploadPanel'

// export default function ZoneBulkUploadPage() {
//   return (
//     <PageContainer className="grid gap-6 py-10">
//       <h1 className="text-3xl font-bold">Bulk upload</h1>
//       <BulkUploadPanel />
//     </PageContainer>
//   )
// }
import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/router/paths'
import { PageContainer } from '@/components/shared/PageContainer'
import { BulkUploadPanel } from '@/features/imports/BulkUploadPanel'

export default function ZoneBulkUploadPage() {
  return (
    <PageContainer className="grid grid-cols-[minmax(0,1fr)] gap-6 py-6 sm:gap-8 sm:py-10">
      <header>
        <Link
          to={paths.zone.delegates}
          className="inline-flex items-center gap-1.5 rounded-full text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        >
          <ArrowLeft aria-hidden className="size-4" />
          Delegates
        </Link>
        <h1 className="mt-4 text-2xl font-bold sm:text-3xl">Bulk upload</h1>
        <p className="mt-1 text-muted-foreground">Add many delegates at once from a CSV file.</p>
      </header>
      <BulkUploadPanel />
    </PageContainer>
  )
}