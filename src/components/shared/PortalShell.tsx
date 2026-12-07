// import type { CSSProperties } from 'react'
// import { Link, Outlet, useLocation } from 'react-router-dom'

// import logo from '@/assets/test.png'
// import { paths } from '@/app/router/paths'
// import {
//   Breadcrumb,
//   BreadcrumbItem,
//   BreadcrumbLink,
//   BreadcrumbList,
//   BreadcrumbPage,
//   BreadcrumbSeparator,
// } from '@/components/ui/breadcrumb'
// import {
//   Sidebar,
//   SidebarContent,
//   SidebarFooter,
//   SidebarGroup,
//   SidebarGroupContent,
//   SidebarGroupLabel,
//   SidebarHeader,
//   SidebarInset,
//   SidebarMenu,
//   SidebarMenuButton,
//   SidebarMenuItem,
//   SidebarProvider,
//   SidebarRail,
//   SidebarTrigger,
// } from '@/components/ui/sidebar'
// import { TooltipProvider } from '@/components/ui/tooltip'
// import { cn } from '@/lib/utils'
// import { isNavItemActive, toneColor, type PortalNavGroup, type PortalTone } from './portalNav'
// import { PortalTabBar } from './PortalTabBar'
// import { UserMenu } from './UserMenu'

// interface PortalShellProps {
//   tone: PortalTone
//   /** Shown beside the logo */
//   title: string
//   subtitle: string
//   /** First breadcrumb, linking to the portal's dashboard */
//   home: { label: string; to: string }
//   groups: PortalNavGroup[]
//   /** Breadcrumb names for pages that have no sidebar link */
//   extraTitles?: Record<string, string>
//   /** Keep the portal white even when the site theme is dark */
//   forceLight?: boolean
// }

// const lightTokens = {
//   colorScheme: 'light',
//   '--background': '#ffffff',
//   '--foreground': '#14172b',
//   '--card': '#ffffff',
//   '--card-foreground': '#14172b',
//   '--popover': '#ffffff',
//   '--popover-foreground': '#14172b',
//   '--secondary': '#f1f3f9',
//   '--secondary-foreground': '#14172b',
//   '--muted': '#f1f3f9',
//   '--muted-foreground': '#565b78',
//   '--accent': 'rgb(51 64 245 / 0.08)',
//   '--accent-foreground': '#14172b',
//   '--border': 'rgb(20 23 43 / 0.1)',
//   '--input': 'rgb(20 23 43 / 0.15)',
// } as CSSProperties

// function sidebarTokens(color: string) {
//   return {
//     '--portal-color': color,
//     '--sidebar': color,
//     '--sidebar-foreground': '#ffffff',
//     '--sidebar-accent': 'rgb(255 255 255 / 0.16)',
//     '--sidebar-accent-foreground': '#ffffff',
//     '--sidebar-border': 'rgb(255 255 255 / 0.18)',
//     '--sidebar-ring': '#ffffff',
//   } as CSSProperties
// }

// function Brand({ title, subtitle }: { title: string; subtitle: string }) {
//   return (
//     <Link to={paths.public.home} className="flex min-w-0 items-center gap-3 text-white" aria-label="ITYPLC home">
//       <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-white group-data-[collapsible=icon]:size-8">
//         <img src={logo} alt="" className="size-full -translate-y-[6%] scale-110 object-contain" />
//       </span>
//       <span className="min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
//         <span className="block truncate font-display text-sm font-bold">{title}</span>
//         <span className="block truncate text-xs text-white/80">{subtitle}</span>
//       </span>
//     </Link>
//   )
// }

// /**
//  * The frame shared by the zone (pink) and admin (blue) portals.
//  * Desktop (md+): the coloured sidebar sits on a coloured frame and the page is a rounded white panel
//  * inset into it, with a collapsible sidebar (Ctrl/Cmd + B) and a breadcrumb bar.
//  * Phones: coloured top bar and the bottom tab bar.
//  */
// export function PortalShell({ tone, title, subtitle, home, groups, extraTitles, forceLight = false }: PortalShellProps) {
//   const color = toneColor[tone]
//   const { pathname } = useLocation()
//   const items = groups.flatMap((group) => group.items)
//   const ariaLabel = subtitle
//   const pageTitle = items.find((item) => isNavItemActive(item, pathname))?.label ?? extraTitles?.[pathname] ?? 'Page'

//   return (
//     <TooltipProvider>
//       <SidebarProvider
//         // md:bg-sidebar paints the frame around the inset panel in the portal colour (pink or blue)
//         className="flex-col bg-background text-foreground md:flex-row md:bg-sidebar"
//         style={{ ...(forceLight ? lightTokens : {}), ...sidebarTokens(color) }}
//       >
//         <Sidebar variant="inset" collapsible="icon">
//           <SidebarHeader className="border-b border-dashed border-sidebar-border p-4 group-data-[collapsible=icon]:px-2">
//             <Brand title={title} subtitle={subtitle} />
//           </SidebarHeader>

//           <SidebarContent>
//             <nav aria-label={ariaLabel}>
//               {groups.map((group) => (
//                 <SidebarGroup key={group.label} className="px-3 group-data-[collapsible=icon]:px-2">
//                   <SidebarGroupLabel className="text-white/70">{group.label}</SidebarGroupLabel>
//                   <SidebarGroupContent>
//                     <SidebarMenu className="gap-1">
//                       {group.items.map((item) => {
//                         const active = isNavItemActive(item, pathname)
//                         return (
//                           <SidebarMenuItem key={item.to}>
//                             <SidebarMenuButton
//                               render={<Link to={item.to} aria-current={active ? 'page' : undefined} />}
//                               isActive={active}
//                               tooltip={item.label}
//                               className={cn(
//                                 'h-9 rounded-lg font-medium',
//                                 // Active item is a card in the page colour, with a soft shadow, like a tab lifted off the sidebar
//                                 active && 'bg-background! font-semibold! text-[var(--portal-color)]! shadow-sm ring-1 ring-black/5',
//                               )}
//                             >
//                               <item.icon aria-hidden />
//                               <span>{item.label}</span>
//                             </SidebarMenuButton>
//                           </SidebarMenuItem>
//                         )
//                       })}
//                     </SidebarMenu>
//                   </SidebarGroupContent>
//                 </SidebarGroup>
//               ))}
//             </nav>
//           </SidebarContent>

//           <SidebarFooter className="border-t border-dashed border-sidebar-border p-3 group-data-[collapsible=icon]:px-2">
//             <UserMenu />
//           </SidebarFooter>
//           <SidebarRail />
//         </Sidebar>

//         {/* Phones: top bar */}
//         <header
//           className="sticky top-0 z-30 flex items-center justify-between gap-3 rounded-b-[2rem] px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-6 text-white shadow-lg shadow-black/10 md:hidden"
//           style={{ backgroundColor: color }}
//         >
//           <Brand title={title} subtitle={subtitle} />
//           <UserMenu />
//         </header>

//         {/* Bottom padding keeps content clear of the attached tab bar on phones */}
//         <SidebarInset className="min-w-0 overflow-x-clip pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0">
//           <div className="sticky top-0 z-20 hidden h-14 shrink-0 items-center gap-3 border-b border-border bg-background px-4 md:flex md:rounded-t-xl">
//             <SidebarTrigger className="text-muted-foreground" />
//             <Breadcrumb>
//               <BreadcrumbList>
//                 <BreadcrumbItem>
//                   <BreadcrumbLink render={<Link to={home.to} />}>{home.label}</BreadcrumbLink>
//                 </BreadcrumbItem>
//                 <BreadcrumbSeparator />
//                 <BreadcrumbItem>
//                   <BreadcrumbPage>{pageTitle}</BreadcrumbPage>
//                 </BreadcrumbItem>
//               </BreadcrumbList>
//             </Breadcrumb>
//           </div>

//           {/* Keyed by route so each page eases in when you move between links */}
//           <div key={pathname} className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300 motion-reduce:animate-none">
//             <Outlet />
//           </div>
//         </SidebarInset>

//         <PortalTabBar items={items} color={color} ariaLabel={ariaLabel} />
//       </SidebarProvider>
//     </TooltipProvider>
//   )
// }
import type { CSSProperties } from 'react'
import { Link, Outlet, useLocation } from 'react-router-dom'

import logo from '@/assets/test.png'
import { paths } from '@/app/router/paths'
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { TooltipProvider } from '@/components/ui/tooltip'
import { BLUE, PINK } from '@/features/auth/authStyles'
import { cn } from '@/lib/utils'
import { isNavItemActive, type PortalNavGroup, type PortalTone } from './portalNav'
import { PortalTabBar } from './PortalTabBar'
import { UserMenu } from './UserMenu'

interface PortalShellProps {
  tone: PortalTone
  /** Shown beside the logo */
  title: string
  subtitle: string
  /** First breadcrumb, linking to the portal's dashboard */
  home: { label: string; to: string }
  groups: PortalNavGroup[]
  /** Breadcrumb names for pages that have no sidebar link */
  extraTitles?: Record<string, string>
  /** Keep the portal white even when the site theme is dark */
  forceLight?: boolean
}

const lightTokens = {
  colorScheme: 'light',
  '--background': '#ffffff',
  '--foreground': '#14172b',
  '--card': '#ffffff',
  '--card-foreground': '#14172b',
  '--popover': '#ffffff',
  '--popover-foreground': '#14172b',
  '--secondary': '#f1f3f9',
  '--secondary-foreground': '#14172b',
  '--muted': '#f1f3f9',
  '--muted-foreground': '#565b78',
  '--accent': 'rgb(51 64 245 / 0.08)',
  '--accent-foreground': '#14172b',
  '--border': 'rgb(20 23 43 / 0.1)',
  '--input': 'rgb(20 23 43 / 0.15)',
} as CSSProperties

function sidebarTokens(color: string) {
  return {
    '--portal-color': color,
    '--sidebar': color,
    '--sidebar-foreground': '#ffffff',
    '--sidebar-accent': 'rgb(255 255 255 / 0.16)',
    '--sidebar-accent-foreground': '#ffffff',
    '--sidebar-border': 'rgb(255 255 255 / 0.18)',
    '--sidebar-ring': '#ffffff',
    // The dashboard panel: a whisper of grey, so the white cards on it stand out
    '--panel': 'color-mix(in oklab, var(--muted) 45%, var(--background))',
  } as CSSProperties
}

function Brand({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <Link to={paths.public.home} className="flex min-w-0 items-center gap-3 text-white" aria-label="ITYPLC home">
      <span className="grid size-10 shrink-0 place-items-center overflow-hidden rounded-xl bg-white group-data-[collapsible=icon]:size-8">
        <img src={logo} alt="" className="size-full -translate-y-[6%] scale-110 object-contain" />
      </span>
      <span className="min-w-0 leading-tight group-data-[collapsible=icon]:hidden">
        <span className="block truncate font-display text-sm font-bold">{title}</span>
        <span className="block truncate text-xs text-white/80">{subtitle}</span>
      </span>
    </Link>
  )
}

/**
 * The frame shared by the zone (pink) and admin (blue) portals.
 * Desktop (md+): a rounded, coloured sidebar card on a light frame, next to the dashboard as a
 * rounded bordered panel. Collapsible sidebar (Ctrl/Cmd + B) and a breadcrumb bar.
 * Phones: coloured top bar and the bottom tab bar.
 */
export function PortalShell({ tone, title, subtitle, home, groups, extraTitles, forceLight = false }: PortalShellProps) {
  const color = tone === 'blue' ? BLUE : PINK
  const { pathname } = useLocation()
  const items = groups.flatMap((group) => group.items)
  const ariaLabel = subtitle
  const pageTitle = items.find((item) => isNavItemActive(item, pathname))?.label ?? extraTitles?.[pathname] ?? 'Page'

  return (
    <TooltipProvider>
      <SidebarProvider
        // Desktop: light frame (md:bg-muted!), and the sidebar card painted with --portal-color directly,
        // so neither depends on the theme's sidebar colour variable.
        className={cn(
          'flex-col bg-background text-foreground md:flex-row md:bg-muted!',
          'md:[&_[data-slot=sidebar-inner]]:overflow-hidden md:[&_[data-slot=sidebar-inner]]:rounded-2xl',
          'md:[&_[data-slot=sidebar-inner]]:bg-[var(--portal-color)] md:[&_[data-slot=sidebar-inner]]:shadow-md',
        )}
        style={{ ...(forceLight ? lightTokens : {}), ...sidebarTokens(color) }}
      >
        <Sidebar variant="inset" collapsible="icon">
          <SidebarHeader className="border-b border-dashed border-sidebar-border p-4 group-data-[collapsible=icon]:px-2">
            <Brand title={title} subtitle={subtitle} />
          </SidebarHeader>

          <SidebarContent>
            <nav aria-label={ariaLabel}>
              {groups.map((group) => (
                <SidebarGroup key={group.label} className="px-3 group-data-[collapsible=icon]:px-2">
                  <SidebarGroupLabel className="text-[0.6875rem] font-semibold tracking-wider text-white/70 uppercase">
                    {group.label}
                  </SidebarGroupLabel>
                  <SidebarGroupContent>
                    <SidebarMenu className="gap-1">
                      {group.items.map((item) => {
                        const active = isNavItemActive(item, pathname)
                        return (
                          <SidebarMenuItem key={item.to}>
                            <SidebarMenuButton
                              render={<Link to={item.to} aria-current={active ? 'page' : undefined} />}
                              isActive={active}
                              tooltip={item.label}
                              className={cn(
                                // Links are white on the coloured sidebar (set here so no global link colour can override it)
                                'h-9 rounded-lg font-medium text-white hover:text-white',
                                // Active item takes the dashboard panel's colour, so it reads as part of the page
                                active && 'bg-[var(--panel)]! font-semibold! text-[var(--portal-color)]! shadow-sm',
                              )}
                            >
                              <item.icon aria-hidden />
                              <span>{item.label}</span>
                            </SidebarMenuButton>
                          </SidebarMenuItem>
                        )
                      })}
                    </SidebarMenu>
                  </SidebarGroupContent>
                </SidebarGroup>
              ))}
            </nav>
          </SidebarContent>

          <SidebarFooter className="border-t border-dashed border-sidebar-border p-3 group-data-[collapsible=icon]:px-2">
            <UserMenu />
          </SidebarFooter>
          <SidebarRail />
        </Sidebar>

        {/* Phones: top bar */}
        <header
          className="sticky top-0 z-30 flex items-center justify-between gap-3 rounded-b-[2rem] px-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-6 text-white shadow-lg shadow-black/10 md:hidden"
          style={{ backgroundColor: color }}
        >
          <Brand title={title} subtitle={subtitle} />
          <UserMenu />
        </header>

        {/* Bottom padding keeps content clear of the attached tab bar on phones.
            On desktop this is the dashboard panel: rounded, bordered, with the soft --panel background. */}
        <SidebarInset
          className={cn(
            'min-w-0 overflow-x-clip pb-[calc(5.5rem+env(safe-area-inset-bottom))] md:pb-0',
            'md:bg-[var(--panel)] md:peer-data-[variant=inset]:rounded-2xl md:peer-data-[variant=inset]:border md:peer-data-[variant=inset]:border-border',
          )}
        >
          <div className="sticky top-0 z-20 hidden h-14 shrink-0 items-center gap-3 border-b border-border bg-[var(--panel)] px-4 md:flex md:rounded-t-2xl">
            <SidebarTrigger className="text-muted-foreground" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink render={<Link to={home.to} />}>{home.label}</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{pageTitle}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>

          {/* Keyed by route so each page eases in when you move between links */}
          <div key={pathname} className="animate-in fade-in-0 slide-in-from-bottom-2 duration-300 motion-reduce:animate-none">
            <Outlet />
          </div>
        </SidebarInset>

        <PortalTabBar items={items} color={color} ariaLabel={ariaLabel} />
      </SidebarProvider>
    </TooltipProvider>
  )
}