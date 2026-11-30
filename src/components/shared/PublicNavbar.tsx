// import { useEffect, useState } from 'react'
// import { Link, NavLink } from 'react-router-dom'
// import { Menu, X, ArrowUpRight } from 'lucide-react'

// import { paths } from '@/app/router/paths'
// import { useTheme } from '@/lib/use-theme'

// const navItems: {
//   to: string
//   label: string
//   description: string
//   end?: boolean
// }[] = [
//   {
//     to: paths.public.home,
//     label: 'Home',
//     description: 'Start here.',
//     end: true,
//   },
//   {
//     to: paths.public.about,
//     label: 'About',
//     description: 'Who we are and why we gather.',
//   },
//   {
//     to: paths.public.gallery,
//     label: 'Gallery',
//     description: 'Moments from the conference.',
//   },
//   {
//     to: paths.public.faqs,
//     label: 'FAQs',
//     description: 'Answers to common questions.',
//   },
//   {
//     to: paths.public.contact,
//     label: 'Contact',
//     description: 'Reach the team.',
//   },
// ]

// export function PublicNavbar() {
//   const [menuOpen, setMenuOpen] = useState(false)
//   const { dark, toggle: toggleTheme } = useTheme()

//   const closeMenu = () => setMenuOpen(false)

//   useEffect(() => {
//     if (!menuOpen) return

//     const onKey = (e: KeyboardEvent) => {
//       if (e.key === 'Escape') closeMenu()
//     }

//     window.addEventListener('keydown', onKey)

//     return () => window.removeEventListener('keydown', onKey)
//   }, [menuOpen])

//   return (
//     <header className="pointer-events-none sticky top-0 z-50 flex h-[84px] justify-center pt-4">
//       {/* Click-outside layer */}
//       {menuOpen && (
//         <button
//           type="button"
//           aria-label="Close navigation menu"
//           onClick={closeMenu}
//           className="pointer-events-auto fixed inset-0 -z-10 cursor-default"
//         />
//       )}

//       <div className="pointer-events-auto relative">
//         {/* Main Navbar */}
//         <div className="flex h-[56px] items-center gap-3 rounded-full border border-border bg-card/80 p-1.5 pl-6 pr-2 shadow-lg shadow-foreground/5 backdrop-blur-xl backdrop-saturate-150">
//           {/* Logo */}
//           <Link
//             to={paths.public.home}
//             onClick={closeMenu}
//             aria-label="ITYPLC Home"
//             className="font-display text-xl font-extrabold leading-none tracking-[-0.06em] text-foreground"
//           >
//             ITYPLC<span className="text-primary">.</span>
//           </Link>

//           {/* Register Button */}
//           <Link
//             to={paths.public.register}
//             onClick={closeMenu}
//             className="ml-3 inline-flex h-11 items-center gap-2 rounded-full bg-primary px-6 font-display text-sm font-bold text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.2)] transition-all duration-300 hover:bg-primary/85"
//           >
//             Register
//             <ArrowUpRight size={16} strokeWidth={2} />
//           </Link>

//           {/* Menu Toggle */}
//           <button
//             type="button"
//             onClick={() => setMenuOpen((open) => !open)}
//             aria-label={
//               menuOpen ? 'Close navigation menu' : 'Open navigation menu'
//             }
//             aria-expanded={menuOpen}
//             aria-controls="site-menu"
//             className="flex size-11 items-center justify-center rounded-full bg-muted text-foreground transition-colors hover:bg-accent hover:text-primary"
//           >
//             {menuOpen ? (
//               <X size={18} strokeWidth={1.8} />
//             ) : (
//               <Menu size={18} strokeWidth={1.8} />
//             )}
//           </button>
//         </div>

//         {/* Dropdown Navigation */}
//         <div
//           id="site-menu"
//           aria-hidden={!menuOpen}
//           className={`absolute left-1/2 top-full mt-2 w-[min(92vw,380px)] -translate-x-1/2 origin-top overflow-hidden rounded-3xl border border-border bg-card shadow-xl shadow-foreground/10 transition-all duration-200 ease-out ${
//             menuOpen
//               ? 'visible scale-100 opacity-100'
//               : 'invisible scale-95 opacity-0'
//           }`}
//         >
//           <nav aria-label="Primary navigation" className="flex flex-col">
//             {navItems.map((item) => (
//               <NavLink
//                 key={item.to}
//                 to={item.to}
//                 end={item.end}
//                 onClick={closeMenu}
//                 tabIndex={menuOpen ? 0 : -1}
//                 className={({ isActive }) =>
//                   `group border-b border-border px-6 py-4 transition-colors hover:bg-accent ${
//                     isActive ? 'bg-accent' : ''
//                   }`
//                 }
//               >
//                 {({ isActive }) => (
//                   <>
//                     {/* Navigation Label + Arrow */}
//                     <div className="flex items-center justify-between">
//                       <span
//                         className={`font-display text-lg font-semibold tracking-tight ${
//                           isActive ? 'text-primary' : 'text-foreground'
//                         }`}
//                       >
//                         {item.label}
//                       </span>

//                       <ArrowUpRight
//                         size={18}
//                         strokeWidth={1.8}
//                         className={`shrink-0 transition-all duration-300 ${
//                           isActive
//                             ? 'translate-x-0.5 -translate-y-0.5 text-primary'
//                             : 'text-muted-foreground/50 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary'
//                         }`}
//                       />
//                     </div>

//                     {/* Description */}
//                     <span className="mt-1 block text-sm text-muted-foreground">
//                       {item.description}
//                     </span>
//                   </>
//                 )}
//               </NavLink>
//             ))}
//           </nav>

//           {/* Theme switch row */}
//           <button
//             type="button"
//             role="switch"
//             aria-checked={dark}
//             onClick={toggleTheme}
//             tabIndex={menuOpen ? 0 : -1}
//             className="flex w-full items-center justify-between px-6 py-4 text-left transition-colors hover:bg-accent"
//           >
//             <span className="font-display text-base font-semibold text-foreground">
//               Dark theme
//             </span>

//             <span className="flex items-center gap-3">
//               <span className="text-sm text-muted-foreground">
//                 {dark ? 'On' : 'Off'}
//               </span>
//               <span
//                 aria-hidden
//                 className={`relative h-6 w-11 rounded-full transition-colors duration-300 ${
//                   dark ? 'bg-primary' : 'bg-muted-foreground/30'
//                 }`}
//               >
//                 <span
//                   className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform duration-300 ${
//                     dark ? 'translate-x-5' : 'translate-x-0'
//                   }`}
//                 />
//               </span>
//             </span>
//           </button>
//         </div>
//       </div>
//     </header>
//   )
// }

import { useEffect, useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Menu, X, ArrowUpRight } from 'lucide-react'

import logoIcon from '@/assets/logoicon.png'
import { paths } from '@/app/router/paths'

// Scroll distance (in px) before the navbar turns into the round pill
const SCROLL_THRESHOLD = 70

const navItems: {
  to: string
  label: string
  description: string
  end?: boolean
}[] = [
  {
    to: paths.public.home,
    label: 'Home',
    description: 'Start here.',
    end: true,
  },
  {
    to: paths.public.about,
    label: 'About',
    description: 'Who we are and why we gather.',
  },
  {
    to: paths.public.gallery,
    label: 'Gallery',
    description: 'Moments from the conference.',
  },
  {
    to: paths.public.faqs,
    label: 'FAQs',
    description: 'Answers to common questions.',
  },
  {
    to: paths.public.contact,
    label: 'Contact',
    description: 'Reach the team.',
  },
]

export function PublicNavbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  const closeMenu = () => setMenuOpen(false)

  // Switch between the open navbar (top) and the round pill (scrolled)
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLL_THRESHOLD)

    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })

    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useEffect(() => {
    if (!menuOpen) return

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeMenu()
    }

    window.addEventListener('keydown', onKey)

    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  return (
    <header className="pointer-events-none sticky top-0 z-50 flex h-[84px] items-center justify-center px-4 sm:px-6">
      {/* Click-outside layer */}
      {menuOpen && (
        <button
          type="button"
          aria-label="Close navigation menu"
          onClick={closeMenu}
          className="pointer-events-auto fixed inset-0 -z-10 cursor-default"
        />
      )}

      {/* Main Navbar: open at the top, round pill once scrolled */}
      <div
        className={`pointer-events-auto flex w-full items-center justify-between border transition-all duration-300 ease-out motion-reduce:transition-none ${
          scrolled
            ? 'h-[68px] max-w-[340px] rounded-full border-border bg-card/80 py-1 pl-3 pr-2 shadow-lg shadow-foreground/5 backdrop-blur-xl backdrop-saturate-150'
            : 'h-[72px] max-w-[100%] rounded-full border-transparent bg-transparent p-0 shadow-none sm:h-[80px]'
        }`}
      >
        {/* Logo */}
        <Link
          to={paths.public.home}
          onClick={closeMenu}
          aria-label="ITYPLC Home"
          className="flex shrink-0 items-center"
        >
          <img
            src={logoIcon}
            alt=""
            aria-hidden
            className={`w-auto shrink-0 object-contain transition-all duration-300 ease-out motion-reduce:transition-none ${
              scrolled ? 'h-14' : 'h-16 sm:h-20'
            }`}
          />
        </Link>

        {/* Actions */}
        <div className="flex items-center gap-2">
          {/* Register Button */}
          <Link
            to={paths.public.register}
            onClick={closeMenu}
            className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 font-display text-sm font-bold text-primary-foreground shadow-[inset_0_1px_0_rgb(255_255_255/0.2)] transition-all duration-300 hover:bg-primary/85"
          >
            Register
            <ArrowUpRight size={16} strokeWidth={2} />
          </Link>

          {/* Menu Toggle */}
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-label={
              menuOpen ? 'Close navigation menu' : 'Open navigation menu'
            }
            aria-expanded={menuOpen}
            aria-controls="site-menu"
            className="flex size-11 items-center justify-center rounded-full bg-muted text-foreground transition-colors hover:bg-accent hover:text-primary"
          >
            {menuOpen ? (
              <X size={18} strokeWidth={1.8} />
            ) : (
              <Menu size={18} strokeWidth={1.8} />
            )}
          </button>
        </div>
      </div>

      {/* Dropdown Navigation: right-aligned at the top, centered under the pill when scrolled */}
      <div
        id="site-menu"
        aria-hidden={!menuOpen}
        className={`pointer-events-auto absolute top-[84px] w-[min(92vw,380px)] overflow-hidden rounded-3xl border border-border bg-card shadow-xl shadow-foreground/10 transition-all duration-200 ease-out motion-reduce:transition-none ${
          scrolled
            ? 'left-1/2 origin-top -translate-x-1/2'
            : 'right-4 origin-top-right sm:right-6'
        } ${
          menuOpen
            ? 'visible scale-100 opacity-100'
            : 'invisible scale-95 opacity-0'
        }`}
      >
        <nav aria-label="Primary navigation" className="flex flex-col">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={closeMenu}
              tabIndex={menuOpen ? 0 : -1}
              className={({ isActive }) =>
                `group border-b border-border px-6 py-4 transition-colors last:border-b-0 hover:bg-accent ${
                  isActive ? 'bg-accent' : ''
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {/* Navigation Label + Arrow */}
                  <div className="flex items-center justify-between">
                    <span
                      className={`font-display text-lg font-semibold tracking-tight ${
                        isActive ? 'text-primary' : 'text-foreground'
                      }`}
                    >
                      {item.label}
                    </span>

                    <ArrowUpRight
                      size={18}
                      strokeWidth={1.8}
                      className={`shrink-0 transition-all duration-300 ${
                        isActive
                          ? 'translate-x-0.5 -translate-y-0.5 text-primary'
                          : 'text-muted-foreground/50 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary'
                      }`}
                    />
                  </div>

                  {/* Description */}
                  <span className="mt-1 block text-sm text-muted-foreground">
                    {item.description}
                  </span>
                </>
              )}
            </NavLink>
          ))}
        </nav>
      </div>
    </header>
  )
}