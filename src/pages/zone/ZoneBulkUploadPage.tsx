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

// import { CloudUpload } from 'lucide-react'

// import { PageContainer } from '@/components/shared/PageContainer'
// import { BulkUploadPanel } from '@/features/imports/BulkUploadPanel'

// export default function ZoneBulkUploadPage() {
//   return (
//     <PageContainer className="grid max-w-7xl grid-cols-[minmax(0,1fr)] gap-6 py-6 sm:py-8">
//       <header className="flex items-center gap-4">
//         <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary" aria-hidden>
//           <CloudUpload className="size-7" />
//         </span>
//         <div>
//           <h1 className="text-2xl font-bold sm:text-3xl">Bulk Upload</h1>
//           <p className="mt-1 text-sm text-muted-foreground">Add multiple delegates to your zone in a few simple steps.</p>
//         </div>
//       </header>
//       <BulkUploadPanel />
//     </PageContainer>
//   )
// }
