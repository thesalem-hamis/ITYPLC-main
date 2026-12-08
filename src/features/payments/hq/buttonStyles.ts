/** One button system for the HQ payments screens: pill shape, same type, same focus ring. */
const base =
  'inline-flex items-center justify-center gap-2 rounded-full font-semibold whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50'

/** Sizes: row actions, dialogs and header actions, full-width form submit */
export const btnSm = 'h-9 px-4 text-[13px]'
export const btnMd = 'h-10 px-5 text-sm'
export const btnLg = 'h-11 px-5 text-sm'

export const btnPrimary = `${base} bg-primary text-primary-foreground shadow-sm shadow-primary/25 hover:bg-primary/90`
export const btnOutline = `${base} border border-border bg-white text-foreground shadow-sm hover:bg-muted/40`
export const btnDanger = `${base} border border-destructive/40 bg-white text-destructive hover:bg-destructive/5`
export const btnDestructive = `${base} bg-destructive text-white shadow-sm hover:bg-destructive/90`
