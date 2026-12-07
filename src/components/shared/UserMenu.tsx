// import { useNavigate } from 'react-router-dom'
// import { LogOut } from 'lucide-react'

// import { useAuth } from '@/lib/auth-context'
// import { NAVY, YELLOW } from '@/features/auth/authStyles'

// /**
//  * Shows the signed-in user and a sign-out button. Sits on the coloured portal
//  * sidebar (admin and zone), so it uses white text.
//  */
// export function UserMenu() {
//   const { session, profile, signOut } = useAuth()
//   const navigate = useNavigate()

//   const onSignOut = async () => {
//     await signOut()
//     navigate('/', { replace: true })
//   }

//   const email = session?.user?.email ?? 'Signed in'
//   const roleLabel = profile?.role === 'hq_admin' ? 'HQ Admin' : 'Zone Admin'
//   const name = profile?.display_name?.trim()
//   const initial = (name || email).charAt(0).toUpperCase()

//   return (
//     <div className="flex items-center gap-3 md:rounded-2xl md:bg-black/10 md:p-3">
//       <span
//         aria-hidden
//         className="grid size-9 shrink-0 place-items-center rounded-full font-display text-sm font-extrabold"
//         style={{ backgroundColor: YELLOW, color: NAVY }}
//       >
//         {initial}
//       </span>
//       <div className="hidden min-w-0 flex-1 sm:block">
//         <p className="truncate text-sm font-semibold text-white">{name || email}</p>
//         <p className="truncate text-xs text-white/70">{name ? email : roleLabel}</p>
//       </div>
//       <button
//         type="button"
//         onClick={onSignOut}
//         className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white hover:text-[#14172b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
//         aria-label="Sign out"
//         title="Sign out"
//       >
//         <LogOut size={16} strokeWidth={1.8} aria-hidden />
//       </button>
//     </div>
//   )
// }

import { useNavigate } from 'react-router-dom'
import { LogOut } from 'lucide-react'

import { useAuth } from '@/lib/auth-context'
import { NAVY, YELLOW } from '@/features/auth/authStyles'

/**
 * Shows the signed-in user and a sign-out button. Sits on the coloured portal
 * sidebar (admin and zone), so it uses white text.
 */
export function UserMenu() {
  const { session, profile, signOut } = useAuth()
  const navigate = useNavigate()

  const onSignOut = async () => {
    await signOut()
    navigate('/', { replace: true })
  }

  const email = session?.user?.email ?? 'Signed in'
  const roleLabel = profile?.role === 'hq_admin' ? 'HQ Admin' : 'Zone Admin'
  const name = profile?.display_name?.trim()
  const initial = (name || email).charAt(0).toUpperCase()

  return (
    <div className="flex items-center gap-3 md:rounded-2xl md:bg-black/10 md:p-3 md:group-data-[collapsible=icon]:flex-col md:group-data-[collapsible=icon]:gap-2 md:group-data-[collapsible=icon]:bg-transparent md:group-data-[collapsible=icon]:p-0">
      <span
        aria-hidden
        className="grid size-9 shrink-0 place-items-center rounded-full md:group-data-[collapsible=icon]:size-8 font-display text-sm font-extrabold"
        style={{ backgroundColor: YELLOW, color: NAVY }}
      >
        {initial}
      </span>
      <div className="hidden min-w-0 flex-1 sm:block md:group-data-[collapsible=icon]:hidden">
        <p className="truncate text-sm font-semibold text-white">{name || email}</p>
        <p className="truncate text-xs text-white/70">{name ? email : roleLabel}</p>
      </div>
      <button
        type="button"
        onClick={onSignOut}
        className="inline-flex size-9 shrink-0 items-center justify-center rounded-full md:group-data-[collapsible=icon]:size-8 bg-white/15 text-white transition-colors hover:bg-white hover:text-[#14172b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        aria-label="Sign out"
        title="Sign out"
      >
        <LogOut size={16} strokeWidth={1.8} aria-hidden />
      </button>
    </div>
  )
}