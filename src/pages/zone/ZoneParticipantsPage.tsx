// import { Download, Plus, Upload } from 'lucide-react'
// import { Link } from 'react-router-dom'

// import { paths } from '@/app/router/paths'
// import { PageContainer } from '@/components/shared/PageContainer'
// import { ParticipantsExplorer } from '@/features/participants/ParticipantsExplorer'
// import { supabase } from '@/lib/supabase'

// const focusRing = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

// export default function ZoneParticipantsPage() {
//   async function exportPaidDelegates() {
//     const { data, error } = await supabase
//       .from('registrations')
//       .select('id,first_name,surname,designation,payment_status,payment_confirmed_at')
//       .eq('registration_status', 'registered')
//       .eq('payment_status', 'paid')
//       .order('surname')
//     if (error) throw error
//     const header = ['Delegate Name','Delegate ID','Registration Category','Payment Status','Payment Date','QR Code Status','Kings Pass Status']
//     const rows = [header]
//     for (const row of data ?? []) {
//       const [ticket, pass] = await Promise.all([
//         supabase.from('registration_tickets').select('issued_at').eq('registration_id', row.id).maybeSingle(),
//         supabase.from('tools_pass_records').select('status').eq('registration_id', row.id).maybeSingle(),
//       ])
//       rows.push([
//         `${row.first_name} ${row.surname}`.trim(),
//         row.id,
//         row.designation ?? '',
//         row.payment_status,
//         row.payment_confirmed_at ?? '',
//         ticket.data ? 'Issued' : 'Pending',
//         pass.data?.status ?? 'Pending',
//       ])
//     }
//     const csv = rows.map((row) => row.map((value) => `"${String(value ?? '').replace(/"/g, '""')}"`).join(',')).join('\r\n')
//     const url = URL.createObjectURL(new Blob(['\ufeff', csv], { type: 'text/csv;charset=utf-8' }))
//     const link = document.createElement('a')
//     link.href = url
//     link.download = `zone-paid-delegates-${new Date().toISOString().slice(0, 10)}.csv`
//     link.click()
//     URL.revokeObjectURL(url)
//   }

//   return (
//     <PageContainer className="grid grid-cols-[minmax(0,1fr)] gap-5 py-5 sm:gap-6 sm:py-8">
//       <header className="flex flex-wrap items-end justify-between gap-4">
//         <div>
//           <h1 className="text-2xl font-bold sm:text-3xl">Your Esteemed Delegates</h1>
//           <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
//             Search, filter and review everyone in your zone. Submit participant payments with evidence from the Payments page; the Super Admin verifies them before they are confirmed.
//           </p>
//         </div>

//         <div className="flex gap-2">
//           <button
//             type="button"
//             onClick={() => void exportPaidDelegates().catch(() => undefined)}
//             className={`inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white/80 px-4 text-sm font-semibold ${focusRing}`}
//           >
//             <Download aria-hidden className="size-4" />
//             Export paid
//           </button>
//           <Link
//             to={paths.zone.bulkUpload}
//             className={`inline-flex h-10 items-center gap-2 rounded-full border border-border bg-white/80 px-4 text-sm font-semibold backdrop-blur-xl transition-colors hover:bg-white ${focusRing}`}
//           >
//             <Upload aria-hidden className="size-4" />
//             Bulk Upload
//           </Link>
//           <Link
//             to={paths.zone.addDelegate}
//             className={`inline-flex h-10 items-center gap-2 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 ${focusRing}`}
//           >
//             <Plus aria-hidden className="size-4" />
//             Add Delegate
//           </Link>
//         </div>
//       </header>

//       <ParticipantsExplorer />
//     </PageContainer>
//   )
// }

import { PageContainer } from '@/components/shared/PageContainer'
import { ZoneDelegates } from '@/features/delegates/ZoneDelegates'

export default function ZoneParticipantsPage() {
  return (
    <PageContainer className="max-w-7xl py-5 sm:py-7">
      <ZoneDelegates />
    </PageContainer>
  )
}
