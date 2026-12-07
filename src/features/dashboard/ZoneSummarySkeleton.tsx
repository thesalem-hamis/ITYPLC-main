// import { GlassCard } from '@/components/shared/GlassCard'

// // Same grid as ZoneSummary, so nothing jumps when the real numbers arrive.
// const gridClass = 'grid grid-cols-[repeat(auto-fit,minmax(14rem,1fr))] gap-3 sm:gap-4'

// /**
//  * A soft bar. They pulse slowly and out of step (each is delayed a little more than the last),
//  * which reads as a gentle wave across the cards rather than everything blinking at once.
//  */
// function Bar({ className = '', step = 0 }: { className?: string; step?: number }) {
//   return (
//     <span
//       aria-hidden
//       className={`block animate-pulse rounded-full bg-[#14172b]/[0.07] [animation-duration:1.8s] motion-reduce:animate-none ${className}`}
//       style={{ animationDelay: `${step * 140}ms` }}
//     />
//   )
// }

// function StatCard({ step, tall = false }: { step: number; tall?: boolean }) {
//   return (
//     <GlassCard className="p-5 sm:p-6">
//       <Bar className="h-3.5 w-3/5" step={step} />
//       <Bar className={tall ? 'mt-3 h-10 w-20' : 'mt-3 h-8 w-16'} step={step + 1} />
//       {tall ? <Bar className="mt-3.5 h-3 w-4/5" step={step + 2} /> : null}
//     </GlassCard>
//   )
// }

// /** Placeholder for ZoneSummary while the counts load: three stat cards, then the breakdown row. */
// export function ZoneSummarySkeleton() {
//   return (
//     <div className="grid gap-6 sm:gap-8" role="status" aria-busy="true">
//       <span className="sr-only">Loading your zone’s registration counts…</span>
//       <div className={gridClass}>
//         {[0, 1, 2].map((i) => (
//           <StatCard key={i} step={i} tall />
//         ))}
//       </div>
//       <section>
//         <h2 className="mb-3 text-lg font-bold sm:mb-4 sm:text-xl">Registration Breakdown</h2>
//         <div className={gridClass}>
//           {[3, 4, 5].map((i) => (
//             <StatCard key={i} step={i} />
//           ))}
//         </div>
//       </section>
//     </div>
//   )
// }

import { Skeleton } from '@/components/ui/skeleton'

export function ZoneSummarySkeleton() {
  return (
    <div role="status" aria-label="Loading counts" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-28 rounded-2xl" />
      ))}
    </div>
  )
}
