// import type { ReactNode } from 'react'
// import { cn } from '@/lib/utils'

// export function GlassCard({ children, className }: { children: ReactNode; className?: string }) {
//   return (
//     <div
//       className={cn(
//         'rounded-3xl border border-white/70 bg-white/55 p-6 shadow-[0_8px_32px_rgb(20_23_43/0.06)] backdrop-blur-xl',
//         className,
//       )}
//     >
//       {children}
//     </div>
//   )
// }
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function GlassCard({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'rounded-3xl border border-white/70 bg-white/55 p-5 shadow-[0_8px_32px_rgb(20_23_43/0.06)] backdrop-blur-xl sm:p-6',
        className,
      )}
    >
      {children}
    </div>
  )
}