// import type { CSSProperties } from 'react'
// import { useLocation } from 'react-router-dom'

// import logo from '@/assets/test2.png'
// import { paths } from '@/app/router/paths'
// import { PageContainer } from '@/components/shared/PageContainer'
// import { BLUE, PINK } from '@/features/auth/authStyles'
// import { cn } from '@/lib/utils'

// export type PortalSkeletonTone = 'pink' | 'blue'

// const toneColor: Record<PortalSkeletonTone, string> = { pink: PINK, blue: BLUE }
// const brand: Record<PortalSkeletonTone, { title: string; subtitle: string }> = {
//   pink: { title: 'ITYPLC Zone Portal', subtitle: 'Zone administration' },
//   blue: { title: 'ITYPLC HQ', subtitle: 'HQ administration' },
// }
// /** How many links each portal has, so the placeholder is the same height as the real sidebar. */
// const navRows: Record<PortalSkeletonTone, number> = { pink: 4, blue: 7 }
// const labelWidths = ['w-20', 'w-24', 'w-28', 'w-16', 'w-24', 'w-20', 'w-16']

// /** The zone portal is always white (same light tokens its layout uses), so the skeleton matches it too. */
// const zoneLightTokens = {
//   colorScheme: 'light',
//   '--background': '#ffffff',
//   '--foreground': '#14172b',
//   '--border': 'rgb(20 23 43 / 0.1)',
//   '--muted-foreground': '#565b78',
// } as CSSProperties

// /**
//  * A soft shape. They pulse slowly and out of step (each delayed a little more than the last),
//  * so it reads as a gentle wave rather than everything blinking at once.
//  * `onColor` is for shapes sitting on the coloured sidebar.
//  */
// function Bone({ className = '', step = 0, onColor = false }: { className?: string; step?: number; onColor?: boolean }) {
//   return (
//     <span
//       aria-hidden
//       className={cn('block animate-pulse [animation-duration:1.8s] motion-reduce:animate-none', onColor ? 'bg-white/20' : 'bg-foreground/[0.07]', className)}
//       style={{ animationDelay: `${step * 140}ms` }}
//     />
//   )
// }

// /** The brand never changes, so it shows for real; only the parts that depend on loading are placeholders. */
// function Brand({ tone, compact = false }: { tone: PortalSkeletonTone; compact?: boolean }) {
//   return (
//     <div className="flex min-w-0 items-center gap-3">
//       <span className={cn('grid shrink-0 place-items-center overflow-hidden rounded-xl bg-white', compact ? 'size-12' : 'size-14')}>
//         <img src={logo} alt="" className="size-full -translate-y-[6%] scale-110 object-contain" />
//       </span>
//       <span className="min-w-0 leading-tight">
//         <span className="block truncate font-display text-base font-bold">{brand[tone].title}</span>
//         <span className="block truncate text-xs text-white/80">{brand[tone].subtitle}</span>
//       </span>
//     </div>
//   )
// }

// function SidebarSkeleton({ tone }: { tone: PortalSkeletonTone }) {
//   const color = toneColor[tone]
//   const rows = Array.from({ length: navRows[tone] }, (_, i) => i)
//   const tabs = rows.slice(0, 5)

//   return (
//     <>
//       {/* Phones: top bar */}
//       <header
//         className="sticky top-0 z-30 flex items-center justify-between gap-3 rounded-b-[2rem] px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-6 text-white shadow-lg shadow-black/10 md:hidden"
//         style={{ backgroundColor: color }}
//       >
//         <Brand tone={tone} compact />
//         <div className="flex items-center gap-3">
//           <Bone onColor className="size-9 rounded-full" />
//           <Bone onColor className="size-9 rounded-full" step={1} />
//         </div>
//       </header>

//       {/* Desktop: sidebar */}
//       <aside
//         className="sticky top-3 m-3 hidden h-[calc(100svh-1.5rem)] w-64 shrink-0 flex-col overflow-hidden rounded-3xl px-4 py-6 text-white shadow-xl shadow-black/10 md:flex"
//         style={{ backgroundColor: color }}
//       >
//         <div className="border-b border-white/15 pb-6">
//           <Brand tone={tone} />
//         </div>

//         <div className="mt-6 flex flex-col gap-2">
//           {rows.map((i) => (
//             <div key={i} className="flex h-11 items-center gap-3 rounded-xl px-3.5">
//               <Bone onColor className="size-5 shrink-0 rounded-md" step={i} />
//               <Bone onColor className={cn('h-3.5 rounded-full', labelWidths[i % labelWidths.length])} step={i + 1} />
//             </div>
//           ))}
//         </div>

//         {/* User menu */}
//         <div className="mt-auto flex items-center gap-3 rounded-2xl bg-black/10 p-3">
//           <Bone onColor className="size-9 shrink-0 rounded-full" />
//           <div className="grid min-w-0 flex-1 gap-2">
//             <Bone onColor className="h-3 w-24 rounded-full" step={1} />
//             <Bone onColor className="h-2.5 w-32 max-w-full rounded-full" step={2} />
//           </div>
//           <Bone onColor className="size-9 shrink-0 rounded-full" step={1} />
//         </div>
//       </aside>

//       {/* Phones: bottom tab bar */}
//       <div
//         aria-hidden
//         className="fixed inset-x-0 bottom-0 z-50 flex rounded-t-3xl px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgb(0_0_0/0.12)] md:hidden"
//         style={{ backgroundColor: color }}
//       >
//         {tabs.map((i) => (
//           <div key={i} className="flex flex-1 flex-col items-center gap-1.5 py-2">
//             <Bone onColor className="size-5 rounded-md" step={i} />
//             <Bone onColor className="h-2.5 w-9 rounded-full" step={i + 1} />
//           </div>
//         ))}
//       </div>
//     </>
//   )
// }

// /** Shaped like the dashboard: heading, one card split in three, then two action cards. */
// function DashboardContentSkeleton() {
//   return (
//     <>
//       <header className="grid gap-4">
//         <Bone className="h-9 w-40 rounded-full" />
//         <Bone className="h-10 w-4/5 max-w-xl rounded-2xl" step={1} />
//         <div className="grid max-w-3xl gap-2.5">
//           <Bone className="h-3.5 w-full rounded-full" step={2} />
//           <Bone className="h-3.5 w-3/5 rounded-full" step={3} />
//         </div>
//       </header>

//       <div className="grid divide-y divide-border overflow-hidden rounded-3xl border border-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
//         {[0, 1, 2].map((i) => (
//           <div key={i} className="p-5 sm:p-6">
//             <div className="flex items-start justify-between gap-3">
//               <Bone className="mt-1 h-3.5 w-3/5 rounded-full" step={i} />
//               <Bone className="size-10 shrink-0 rounded-full" step={i} />
//             </div>
//             <Bone className="mt-4 h-11 w-20 rounded-2xl" step={i + 1} />
//             <Bone className="mt-4 h-3 w-4/5 rounded-full" step={i + 2} />
//           </div>
//         ))}
//       </div>

//       <section className="grid gap-4">
//         <Bone className="h-6 w-36 rounded-full" />
//         <div className="grid gap-4 sm:grid-cols-2">
//           {[0, 1].map((i) => (
//             <div key={i} className="rounded-3xl border border-border p-6">
//               <Bone className="size-14 rounded-full" step={i} />
//               <Bone className="mt-5 h-5 w-40 rounded-full" step={i + 1} />
//               <div className="mt-3 grid gap-2.5">
//                 <Bone className="h-3.5 w-full rounded-full" step={i + 2} />
//                 <Bone className="h-3.5 w-2/3 rounded-full" step={i + 3} />
//               </div>
//               <Bone className="mt-5 h-4 w-32 rounded-full" step={i + 3} />
//             </div>
//           ))}
//         </div>
//       </section>
//     </>
//   )
// }

// /** For any other page: a heading, a line of text and a list card. */
// function GenericContentSkeleton() {
//   return (
//     <>
//       <header className="grid gap-3">
//         <Bone className="h-9 w-2/3 max-w-sm rounded-2xl" />
//         <Bone className="h-3.5 w-full max-w-2xl rounded-full" step={1} />
//       </header>
//       <div className="overflow-hidden rounded-2xl border border-border">
//         {[0, 1, 2, 3, 4, 5].map((i) => (
//           <div key={i} className="flex items-center gap-4 border-b border-border p-4 last:border-b-0">
//             <Bone className="h-4 w-44 max-w-[45%] rounded-full" step={i} />
//             <Bone className="ml-auto h-4 w-24 rounded-full" step={i + 1} />
//           </div>
//         ))}
//       </div>
//     </>
//   )
// }

// /**
//  * Shown while the session loads (the first moment after signing in, or on a refresh), in place of a
//  * bare "Loading…". It has the same shell as the real portal (sidebar, user menu, mobile bars), so
//  * when the session is ready the real portal lands in exactly the same place.
//  */
// export function PortalSkeleton({ tone }: { tone: PortalSkeletonTone }) {
//   const { pathname } = useLocation()
//   const onDashboard = pathname === paths.zone.root || pathname === paths.admin.root

//   return (
//     <div
//       role="status"
//       aria-busy="true"
//       className="flex min-h-svh flex-col bg-background text-foreground md:flex-row"
//       style={tone === 'pink' ? zoneLightTokens : undefined}
//     >
//       <span className="sr-only">Loading your portal…</span>
//       <SidebarSkeleton tone={tone} />
//       <main className="min-w-0 flex-1 overflow-x-clip pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">
//         <PageContainer className="grid grid-cols-[minmax(0,1fr)] gap-8 py-6 sm:gap-10 sm:py-10">
//           {onDashboard ? <DashboardContentSkeleton /> : <GenericContentSkeleton />}
//         </PageContainer>
//       </main>
//     </div>
//   )
// }

import type { CSSProperties } from 'react'
import { useLocation } from 'react-router-dom'

import logo from '@/assets/test2.png'
import { paths } from '@/app/router/paths'
import { PageContainer } from '@/components/shared/PageContainer'
import { BLUE, PINK } from '@/features/auth/authStyles'
import { cn } from '@/lib/utils'

export type PortalSkeletonTone = 'pink' | 'blue'

const toneColor: Record<PortalSkeletonTone, string> = { pink: PINK, blue: BLUE }
const brand: Record<PortalSkeletonTone, { title: string; subtitle: string }> = {
  pink: { title: 'ITYPLC Zone Portal', subtitle: 'Zone administration' },
  blue: { title: 'ITYPLC HQ', subtitle: 'HQ administration' },
}
/** How many links each portal has, so the placeholder is the same height as the real sidebar. */
const navRows: Record<PortalSkeletonTone, number> = { pink: 4, blue: 8 }
const labelWidths = ['w-20', 'w-24', 'w-28', 'w-16', 'w-24', 'w-20', 'w-16', 'w-28']

/** The zone portal is always white (same light tokens its layout uses), so the skeleton matches it too. */
const zoneLightTokens = {
  colorScheme: 'light',
  '--background': '#ffffff',
  '--foreground': '#14172b',
  '--border': 'rgb(20 23 43 / 0.1)',
  '--muted-foreground': '#565b78',
} as CSSProperties

/**
 * A soft shape. They pulse slowly and out of step (each delayed a little more than the last),
 * so it reads as a gentle wave rather than everything blinking at once.
 * `onColor` is for shapes sitting on the coloured sidebar.
 */
function Bone({ className = '', step = 0, onColor = false }: { className?: string; step?: number; onColor?: boolean }) {
  return (
    <span
      aria-hidden
      className={cn('block animate-pulse [animation-duration:1.8s] motion-reduce:animate-none', onColor ? 'bg-white/20' : 'bg-foreground/[0.07]', className)}
      style={{ animationDelay: `${step * 140}ms` }}
    />
  )
}

/** The brand never changes, so it shows for real; only the parts that depend on loading are placeholders. */
function Brand({ tone, compact = false }: { tone: PortalSkeletonTone; compact?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className={cn('grid shrink-0 place-items-center overflow-hidden rounded-xl bg-white', compact ? 'size-12' : 'size-14')}>
        <img src={logo} alt="" className="size-full -translate-y-[6%] scale-110 object-contain" />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block truncate font-display text-base font-bold">{brand[tone].title}</span>
        <span className="block truncate text-xs text-white/80">{brand[tone].subtitle}</span>
      </span>
    </div>
  )
}

function SidebarSkeleton({ tone }: { tone: PortalSkeletonTone }) {
  const color = toneColor[tone]
  const rows = Array.from({ length: navRows[tone] }, (_, i) => i)
  const tabs = rows.slice(0, 5)

  return (
    <>
      {/* Phones: top bar */}
      <header
        className="sticky top-0 z-30 flex items-center justify-between gap-3 rounded-b-[2rem] px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-6 text-white shadow-lg shadow-black/10 md:hidden"
        style={{ backgroundColor: color }}
      >
        <Brand tone={tone} compact />
        <div className="flex items-center gap-3">
          <Bone onColor className="size-9 rounded-full" />
          <Bone onColor className="size-9 rounded-full" step={1} />
        </div>
      </header>

      {/* Desktop: sidebar */}
      <aside
        className="sticky top-0 hidden h-svh w-64 shrink-0 flex-col overflow-hidden px-3 py-4 text-white md:flex"
        style={{ backgroundColor: color }}
      >
        <div className="border-b border-white/15 pb-4">
          <Brand tone={tone} />
        </div>

        <div className="mt-4 flex flex-col gap-1">
          {rows.map((i) => (
            <div key={i} className="flex h-9 items-center gap-2 rounded-lg px-2">
              <Bone onColor className="size-5 shrink-0 rounded-md" step={i} />
              <Bone onColor className={cn('h-3.5 rounded-full', labelWidths[i % labelWidths.length])} step={i + 1} />
            </div>
          ))}
        </div>

        {/* User menu */}
        <div className="mt-auto flex items-center gap-3 rounded-2xl bg-black/10 p-3">
          <Bone onColor className="size-9 shrink-0 rounded-full" />
          <div className="grid min-w-0 flex-1 gap-2">
            <Bone onColor className="h-3 w-24 rounded-full" step={1} />
            <Bone onColor className="h-2.5 w-32 max-w-full rounded-full" step={2} />
          </div>
          <Bone onColor className="size-9 shrink-0 rounded-full" step={1} />
        </div>
      </aside>

      {/* Phones: bottom tab bar */}
      <div
        aria-hidden
        className="fixed inset-x-0 bottom-0 z-50 flex rounded-t-3xl px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgb(0_0_0/0.12)] md:hidden"
        style={{ backgroundColor: color }}
      >
        {tabs.map((i) => (
          <div key={i} className="flex flex-1 flex-col items-center gap-1.5 py-2">
            <Bone onColor className="size-5 rounded-md" step={i} />
            <Bone onColor className="h-2.5 w-9 rounded-full" step={i + 1} />
          </div>
        ))}
      </div>
    </>
  )
}

/** Shaped like the dashboard: heading, one card split in three, then two action cards. */
function DashboardContentSkeleton() {
  return (
    <>
      <header className="grid gap-4">
        <Bone className="h-9 w-40 rounded-full" />
        <Bone className="h-10 w-4/5 max-w-xl rounded-2xl" step={1} />
        <div className="grid max-w-3xl gap-2.5">
          <Bone className="h-3.5 w-full rounded-full" step={2} />
          <Bone className="h-3.5 w-3/5 rounded-full" step={3} />
        </div>
      </header>

      <div className="grid divide-y divide-border overflow-hidden rounded-3xl border border-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
        {[0, 1, 2].map((i) => (
          <div key={i} className="p-5 sm:p-6">
            <div className="flex items-start justify-between gap-3">
              <Bone className="mt-1 h-3.5 w-3/5 rounded-full" step={i} />
              <Bone className="size-10 shrink-0 rounded-full" step={i} />
            </div>
            <Bone className="mt-4 h-11 w-20 rounded-2xl" step={i + 1} />
            <Bone className="mt-4 h-3 w-4/5 rounded-full" step={i + 2} />
          </div>
        ))}
      </div>

      <section className="grid gap-4">
        <Bone className="h-6 w-36 rounded-full" />
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="rounded-3xl border border-border p-6">
              <Bone className="size-14 rounded-full" step={i} />
              <Bone className="mt-5 h-5 w-40 rounded-full" step={i + 1} />
              <div className="mt-3 grid gap-2.5">
                <Bone className="h-3.5 w-full rounded-full" step={i + 2} />
                <Bone className="h-3.5 w-2/3 rounded-full" step={i + 3} />
              </div>
              <Bone className="mt-5 h-4 w-32 rounded-full" step={i + 3} />
            </div>
          ))}
        </div>
      </section>
    </>
  )
}

/** For any other page: a heading, a line of text and a list card. */
function GenericContentSkeleton() {
  return (
    <>
      <header className="grid gap-3">
        <Bone className="h-9 w-2/3 max-w-sm rounded-2xl" />
        <Bone className="h-3.5 w-full max-w-2xl rounded-full" step={1} />
      </header>
      <div className="overflow-hidden rounded-2xl border border-border">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="flex items-center gap-4 border-b border-border p-4 last:border-b-0">
            <Bone className="h-4 w-44 max-w-[45%] rounded-full" step={i} />
            <Bone className="ml-auto h-4 w-24 rounded-full" step={i + 1} />
          </div>
        ))}
      </div>
    </>
  )
}

/**
 * Shown while the session loads (the first moment after signing in, or on a refresh), in place of a
 * bare "Loading…". It has the same shell as the real portal (sidebar, user menu, mobile bars), so
 * when the session is ready the real portal lands in exactly the same place.
 */
export function PortalSkeleton({ tone }: { tone: PortalSkeletonTone }) {
  const { pathname } = useLocation()
  const onDashboard = pathname === paths.zone.root || pathname === paths.admin.root

  return (
    <div
      role="status"
      aria-busy="true"
      className="flex min-h-svh flex-col bg-background text-foreground md:flex-row"
      style={tone === 'pink' ? zoneLightTokens : undefined}
    >
      <span className="sr-only">Loading your portal…</span>
      <SidebarSkeleton tone={tone} />
      <main className="min-w-0 flex-1 overflow-x-clip pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">
        <PageContainer className="grid grid-cols-[minmax(0,1fr)] gap-8 py-6 sm:gap-10 sm:py-10">
          {onDashboard ? <DashboardContentSkeleton /> : <GenericContentSkeleton />}
        </PageContainer>
      </main>
    </div>
  )
}