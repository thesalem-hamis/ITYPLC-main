// import { useEffect, useState } from 'react'
// import { NavLink, useLocation } from 'react-router-dom'
// import { Ellipsis } from 'lucide-react'

// import { cn } from '@/lib/utils'
// import { isNavItemActive } from './portalNav'
// import type { PortalNavItem } from './PortalSidebar'

// /** How many slots the bar has. With more links than this, the last slot becomes "More". */
// const MAX_TABS = 5

// interface PortalTabBarProps {
//   items: PortalNavItem[]
//   /** The portal colour (pink for zone, blue for admin) */
//   color: string
//   ariaLabel: string
// }

// const tabBase =
//   'relative z-10 flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-2 text-[11px] leading-tight transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

// /**
//  * Bottom tab bar for phones, attached to the bottom edge of the screen. Hidden from `md` up,
//  * where the sidebar takes over. A white pill slides to whichever tab is active.
//  * Portals with more than five links keep the first four and tuck the rest into a "More" sheet.
//  */
// export function PortalTabBar({ items, color, ariaLabel }: PortalTabBarProps) {
//   const { pathname } = useLocation()
//   const [open, setOpen] = useState(false)

//   const needsMore = items.length > MAX_TABS
//   const tabs = needsMore ? items.slice(0, MAX_TABS - 1) : items
//   const overflow = needsMore ? items.slice(MAX_TABS - 1) : []
//   const slots = tabs.length + (needsMore ? 1 : 0)

//   const overflowActive = overflow.some((item) => isNavItemActive(item, pathname))
//   const moreLit = needsMore && (overflowActive || open)
//   const tabIndex = tabs.findIndex((item) => isNavItemActive(item, pathname))
//   // Where the pill sits: the More slot when it is lit, otherwise the active tab (hidden if neither)
//   const pillIndex = moreLit ? tabs.length : tabIndex

//   useEffect(() => {
//     if (!open) return
//     const onKey = (event: KeyboardEvent) => {
//       if (event.key === 'Escape') setOpen(false)
//     }
//     window.addEventListener('keydown', onKey)
//     return () => window.removeEventListener('keydown', onKey)
//   }, [open])

//   return (
//     <>
//       {open && overflow.length > 0 ? (
//         <div className="fixed inset-0 z-40 md:hidden">
//           <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
//           <div
//             role="dialog"
//             aria-modal="true"
//             aria-label="More pages"
//             className="absolute inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] grid gap-1 rounded-3xl bg-background p-2 shadow-2xl animate-in fade-in-0 slide-in-from-bottom-3 duration-200 motion-reduce:animate-none"
//           >
//             {overflow.map((item) => {
//               const Icon = item.icon
//               const active = isNavItemActive(item, pathname)
//               return (
//                 <NavLink
//                   key={item.to}
//                   to={item.to}
//                   end={item.end}
//                   onClick={() => setOpen(false)}
//                   className={cn(
//                     'flex h-12 items-center gap-3 rounded-2xl px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
//                     active && 'bg-accent font-semibold',
//                   )}
//                   style={active ? { color } : undefined}
//                 >
//                   <Icon size={20} strokeWidth={1.75} aria-hidden className="shrink-0" />
//                   {item.label}
//                 </NavLink>
//               )
//             })}
//           </div>
//         </div>
//       ) : null}

//       <nav
//         aria-label={ariaLabel}
//         className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-white shadow-[0_-8px_24px_rgb(0_0_0/0.12)] md:hidden"
//         style={{ backgroundColor: color }}
//       >
//         <div className="relative flex items-stretch">
//           {/* The sliding pill: one slot wide, moved by whole slots */}
//           <span
//             aria-hidden
//             className="pointer-events-none absolute inset-y-0 left-0 p-px transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none"
//             style={{ width: `${100 / slots}%`, transform: `translateX(${Math.max(pillIndex, 0) * 100}%)`, opacity: pillIndex < 0 ? 0 : 1 }}
//           >
//             <span className="block size-full rounded-2xl bg-white shadow-sm" />
//           </span>

//           {tabs.map((item) => {
//             const Icon = item.icon
//             return (
//               <NavLink
//                 key={item.to}
//                 to={item.to}
//                 end={item.end}
//                 onClick={() => setOpen(false)}
//                 className={({ isActive }) => cn(tabBase, isActive && !moreLit ? 'font-semibold' : 'font-medium text-white')}
//                 style={({ isActive }) => (isActive && !moreLit ? { color } : undefined)}
//               >
//                 {({ isActive }) => (
//                   <>
//                     <Icon size={20} strokeWidth={1.75} aria-hidden className={cn('shrink-0 transition-transform duration-300', isActive && !moreLit && 'scale-110')} />
//                     <span className="max-w-full truncate">{item.shortLabel ?? item.label}</span>
//                   </>
//                 )}
//               </NavLink>
//             )
//           })}

//           {needsMore ? (
//             <button
//               type="button"
//               aria-haspopup="dialog"
//               aria-expanded={open}
//               onClick={() => setOpen((value) => !value)}
//               className={cn(tabBase, moreLit ? 'font-semibold' : 'font-medium text-white')}
//               style={moreLit ? { color } : undefined}
//             >
//               <Ellipsis size={20} strokeWidth={1.75} aria-hidden className={cn('shrink-0 transition-transform duration-300', moreLit && 'scale-110')} />
//               <span>More</span>
//             </button>
//           ) : null}
//         </div>
//       </nav>
//     </>
//   )
// }

import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import { Ellipsis } from 'lucide-react'

import { cn } from '@/lib/utils'
import { isNavItemActive, type PortalNavItem } from './portalNav'

/** How many slots the bar has. With more links than this, the last slot becomes "More". */
const MAX_TABS = 5

interface PortalTabBarProps {
  items: PortalNavItem[]
  /** The portal colour (pink for zone, blue for admin) */
  color: string
  ariaLabel: string
}

const tabBase =
  'relative z-10 flex min-w-0 flex-1 flex-col items-center justify-center gap-0.5 rounded-2xl px-1 py-2 text-[11px] leading-tight transition-colors duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white'

/**
 * Bottom tab bar for phones, attached to the bottom edge of the screen. Hidden from `md` up,
 * where the sidebar takes over. A white pill slides to whichever tab is active.
 * Portals with more than five links keep the first four and tuck the rest into a "More" sheet.
 */
export function PortalTabBar({ items, color, ariaLabel }: PortalTabBarProps) {
  const { pathname } = useLocation()
  const [open, setOpen] = useState(false)

  const needsMore = items.length > MAX_TABS
  const tabs = needsMore ? items.slice(0, MAX_TABS - 1) : items
  const overflow = needsMore ? items.slice(MAX_TABS - 1) : []
  const slots = tabs.length + (needsMore ? 1 : 0)

  const overflowActive = overflow.some((item) => isNavItemActive(item, pathname))
  const moreLit = needsMore && (overflowActive || open)
  const tabIndex = tabs.findIndex((item) => isNavItemActive(item, pathname))
  // Where the pill sits: the More slot when it is lit, otherwise the active tab (hidden if neither)
  const pillIndex = moreLit ? tabs.length : tabIndex

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      {open && overflow.length > 0 ? (
        <div className="fixed inset-0 z-40 md:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="More pages"
            className="absolute inset-x-3 bottom-[calc(4.75rem+env(safe-area-inset-bottom))] grid gap-1 rounded-3xl bg-background p-2 shadow-2xl animate-in fade-in-0 slide-in-from-bottom-3 duration-200 motion-reduce:animate-none"
          >
            {overflow.map((item) => {
              const Icon = item.icon
              const active = isNavItemActive(item, pathname)
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setOpen(false)}
                  className={cn(
                    'flex h-12 items-center gap-3 rounded-2xl px-4 text-sm font-medium text-foreground transition-colors hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    active && 'bg-accent font-semibold',
                  )}
                  style={active ? { color } : undefined}
                >
                  <Icon size={20} strokeWidth={1.75} aria-hidden className="shrink-0" />
                  {item.label}
                </NavLink>
              )
            })}
          </div>
        </div>
      ) : null}

      <nav
        aria-label={ariaLabel}
        className="fixed inset-x-0 bottom-0 z-50 rounded-t-3xl px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] text-white shadow-[0_-8px_24px_rgb(0_0_0/0.12)] md:hidden"
        style={{ backgroundColor: color }}
      >
        <div className="relative flex items-stretch">
          {/* The sliding pill: one slot wide, moved by whole slots */}
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 p-px transition-[transform,opacity] duration-300 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none"
            style={{ width: `${100 / slots}%`, transform: `translateX(${Math.max(pillIndex, 0) * 100}%)`, opacity: pillIndex < 0 ? 0 : 1 }}
          >
            <span className="block size-full rounded-2xl bg-white shadow-sm" />
          </span>

          {tabs.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                onClick={() => setOpen(false)}
                className={({ isActive }) => cn(tabBase, isActive && !moreLit ? 'font-semibold' : 'font-medium text-white')}
                style={({ isActive }) => (isActive && !moreLit ? { color } : undefined)}
              >
                {({ isActive }) => (
                  <>
                    <Icon size={20} strokeWidth={1.75} aria-hidden className={cn('shrink-0 transition-transform duration-300', isActive && !moreLit && 'scale-110')} />
                    <span className="max-w-full truncate">{item.shortLabel ?? item.label}</span>
                  </>
                )}
              </NavLink>
            )
          })}

          {needsMore ? (
            <button
              type="button"
              aria-haspopup="dialog"
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
              className={cn(tabBase, moreLit ? 'font-semibold' : 'font-medium text-white')}
              style={moreLit ? { color } : undefined}
            >
              <Ellipsis size={20} strokeWidth={1.75} aria-hidden className={cn('shrink-0 transition-transform duration-300', moreLit && 'scale-110')} />
              <span>More</span>
            </button>
          ) : null}
        </div>
      </nav>
    </>
  )
}
