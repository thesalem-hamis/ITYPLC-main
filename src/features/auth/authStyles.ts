/* Handbook palette */
export const BLUE = '#2a45e6'
export const PINK = '#d6168f'
export const YELLOW = '#ffd27a'
export const NAVY = '#14172b'

/** Shared form styling for both sign-in screens */
export const authInputClass =
  'h-13 w-full rounded-xl border border-border bg-muted/40 px-4 text-sm text-foreground outline-none transition-all placeholder:text-muted-foreground/65 hover:border-foreground/30 focus:border-primary focus:bg-background focus:ring-4 focus:ring-primary/10 disabled:cursor-not-allowed disabled:opacity-60'

export const authPrimaryButton =
  'mt-1 inline-flex h-14 w-full items-center justify-center gap-2 rounded-full px-6 font-display text-sm font-bold tracking-wider uppercase transition-all duration-300 hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-60'

/** Inline style for the primary button (handbook yellow with navy text) */
export const authPrimaryButtonStyle = { backgroundColor: YELLOW, color: NAVY }

/** Blue variant of the primary button (used on the admin sign-in) */
export const authBlueButtonStyle = { backgroundColor: BLUE, color: '#ffffff' }

export const authLinkButton =
  'text-sm font-semibold text-primary underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'