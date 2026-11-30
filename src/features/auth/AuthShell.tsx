// import type { ReactNode } from 'react'
// import { PageContainer } from '@/components/shared/PageContainer'
// import { GlassCard } from '@/components/shared/GlassCard'

// export function AuthShell({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
//   return (
//     <main className="relative flex min-h-svh items-center overflow-hidden py-12">
//       <div aria-hidden className="pointer-events-none absolute -top-24 -left-24 size-96 rounded-full bg-[#9fb4ff]/60 blur-3xl" />
//       <div aria-hidden className="pointer-events-none absolute -right-20 bottom-0 size-80 rounded-full bg-[#ffd27a]/50 blur-3xl" />
//       <PageContainer className="relative max-w-md">
//         <GlassCard className="p-8">
//           <h1 className="text-3xl font-bold">{title}</h1>
//           {description ? <p className="mt-2 text-muted-foreground">{description}</p> : null}
//           <div className="mt-6">{children}</div>
//         </GlassCard>
//       </PageContainer>
//     </main>
//   )
// }

import type { CSSProperties, ReactNode } from 'react'
import { authVariants, type AuthVariant } from './authVariants'

interface AuthShellProps {
  title: string
  description?: string
  variant?: AuthVariant
  children: ReactNode
}

export function AuthShell({ title, description, variant = 'admin', children }: AuthShellProps) {
  const v = authVariants[variant]
  const [before, highlight, after] = v.headline

  // Re-point the brand colour for this page only, so buttons and links follow the variant.
  const brandStyle = v.primary
    ? ({ '--primary': v.primary, '--color-primary': v.primary } as CSSProperties)
    : undefined

  return (
    <main style={brandStyle} className="grid min-h-svh bg-background lg:grid-cols-2">
      {/* Form side */}
      <section className="flex items-center justify-center px-6 py-12 sm:px-12">
        <div className="w-full max-w-md">
          <p className="mb-10 text-sm font-semibold tracking-widest text-primary uppercase lg:hidden">{v.label}</p>
          <h1 className="text-4xl font-bold tracking-tight">{title}</h1>
          {description ? <p className="mt-3 text-base text-muted-foreground">{description}</p> : null}
          <div className="mt-8">{children}</div>
        </div>
      </section>

      {/* Banner side (desktop only) */}
      <aside
        className={`hidden text-white lg:flex lg:flex-col lg:justify-between lg:px-16 lg:py-14 xl:px-24 ${v.bannerClass} ${
          v.bannerSide === 'left' ? 'lg:order-first' : ''
        }`}
      >
        <p className="text-sm font-semibold tracking-widest uppercase">{v.label}</p>

        <div>
          <h2 className="text-5xl leading-tight font-bold tracking-tight xl:text-6xl">
            {before}
            <span style={{ color: v.accent }}>{highlight}</span>
            {after}
          </h2>
          {v.blurb ? <p className="mt-6 max-w-md text-lg text-white/80">{v.blurb}</p> : null}
        </div>

        <p className="text-xs font-medium tracking-widest text-white/70 uppercase">
          © {new Date().getFullYear()} ITYPLC · Secured access
        </p>
      </aside>
    </main>
  )
}