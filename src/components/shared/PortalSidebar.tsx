import { Link, useLocation } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'

import logo from '@/assets/test.png'
import { paths } from '@/app/router/paths'
import { BLUE, PINK } from '@/features/auth/authStyles'
import { NavItem } from './NavItems'
import { PortalTabBar } from './PortalTabBar'
import { isNavItemActive } from './portalNav'
import { UserMenu } from './UserMenu'

export type PortalTone = 'pink' | 'blue'

export interface PortalNavItem {
  to: string
  label: string
  /** Shorter label for the phone tab bar, where space is tight */
  shortLabel?: string
  icon: LucideIcon
  end?: boolean
}

interface PortalSidebarProps {
  tone: PortalTone
  title: string
  subtitle: string
  ariaLabel: string
  items: PortalNavItem[]
}

const toneColor: Record<PortalTone, string> = { pink: PINK, blue: BLUE }

function Brand({ title, subtitle, compact = false }: { title: string; subtitle: string; compact?: boolean }) {
  return (
    <Link to={paths.public.home} className="flex min-w-0 items-center gap-3" aria-label="ITYPLC home">
      <span className={`grid shrink-0 place-items-center overflow-hidden rounded-xl bg-white ${compact ? 'size-12' : 'size-14'}`}>
        <img src={logo} alt="" className="size-full -translate-y-[6%] scale-110 object-contain" />
      </span>
      <span className="min-w-0 leading-tight">
        <span className="block truncate font-display text-base font-bold">{title}</span>
        <span className="block truncate text-xs text-white/80">{subtitle}</span>
      </span>
    </Link>
  )
}

/**
 * Navigation for the admin (blue) and zone (pink) portals.
 * Desktop (md+): a sticky, floating rounded sidebar with a tab that slides to the active link.
 * Phones: a roomy top bar (brand + user) and a bottom tab bar attached to the bottom edge.
 * Pages need bottom padding on phones so the tab bar never covers content (see the layouts).
 */
export function PortalSidebar({ tone, title, subtitle, ariaLabel, items }: PortalSidebarProps) {
  const color = toneColor[tone]
  const { pathname } = useLocation()
  const activeIndex = items.findIndex((item) => isNavItemActive(item, pathname))

  return (
    <>
      {/* Phones: top bar */}
      <header
        className="sticky top-0 z-30 flex items-center justify-between gap-3 rounded-b-[2rem] px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-6 text-white shadow-lg shadow-black/10 md:hidden"
        style={{ backgroundColor: color }}
      >
        <Brand title={title} subtitle={subtitle} compact />
        <UserMenu />
      </header>

      {/* Desktop: floating sidebar */}
      <aside
        className="sticky top-3 m-3 hidden h-[calc(100svh-1.5rem)] w-64 shrink-0 flex-col overflow-hidden rounded-3xl px-4 py-6 text-white shadow-xl shadow-black/10 md:flex"
        style={{ backgroundColor: color }}
      >
        <div className="border-b border-white/15 pb-6">
          <Brand title={title} subtitle={subtitle} />
        </div>

        <nav aria-label={ariaLabel} className="relative mt-6 flex flex-col gap-2">
          {/* One tab in the page colour that glides to the active link. Each row is 2.75rem + a 0.5rem gap. */}
          <span
            aria-hidden
            className="pointer-events-none absolute top-0 -right-4 left-0 h-11 rounded-l-2xl bg-background transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none"
            style={{ transform: `translateY(calc(${Math.max(activeIndex, 0)} * 3.25rem))`, opacity: activeIndex < 0 ? 0 : 1 }}
          >
            {/* Inverted corners where the tab meets the page */}
            <span aria-hidden className="absolute -top-4 right-0 size-4 rounded-br-2xl" style={{ boxShadow: '4px 4px 0 4px var(--background)' }} />
            <span aria-hidden className="absolute -bottom-4 right-0 size-4 rounded-tr-2xl" style={{ boxShadow: '4px -4px 0 4px var(--background)' }} />
          </span>

          {items.map((item) => (
            <NavItem key={item.to} to={item.to} label={item.label} icon={item.icon} end={item.end} activeColor={color} />
          ))}
        </nav>

        <div className="mt-auto">
          <UserMenu />
        </div>
      </aside>

      {/* Phones: bottom tab bar */}
      <PortalTabBar items={items} color={color} ariaLabel={ariaLabel} />
    </>
  )
}