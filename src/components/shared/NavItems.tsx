import { NavLink } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'

import { cn } from '@/lib/utils'

interface NavItemProps {
  to: string
  label: string
  icon: LucideIcon
  /** Colour of the text and icon while the item is active (the sidebar's colour) */
  activeColor: string
  end?: boolean
}

/**
 * A sidebar link. The tab behind the active link is drawn by PortalSidebar (one shared tab that
 * slides between links), so this link has no background of its own. It must sit above that tab
 * (relative z-10), otherwise the tab covers the text. Inactive links are white; the active one
 * takes the sidebar's colour, fading in step with the tab (both 300ms).
 */
export function NavItem({ to, label, icon: Icon, activeColor, end }: NavItemProps) {
  return (
    <NavLink
      to={to}
      end={end}
      className={({ isActive }) =>
        cn(
          'group relative z-10 flex h-11 shrink-0 items-center gap-3 rounded-xl px-3.5 text-sm whitespace-nowrap transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white',
          isActive ? 'font-semibold' : 'font-medium text-white hover:bg-white/10',
        )
      }
      style={({ isActive }) => (isActive ? { color: activeColor } : undefined)}
    >
      <Icon size={20} strokeWidth={1.75} aria-hidden className="shrink-0 transition-transform duration-300 group-hover:scale-110" />
      {label}
    </NavLink>
  )
}