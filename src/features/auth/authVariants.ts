export type AuthVariant = 'admin' | 'zone'

interface AuthVariantConfig {
  label: string
  bannerClass: string
  bannerSide: 'left' | 'right'
  accent: string // highlighted word colour in the headline
  primary?: string // overrides the brand colour (buttons, links) for this variant
  headline: [before: string, highlight: string, after: string]
  blurb?: string
}

export const authVariants: Record<AuthVariant, AuthVariantConfig> = {
  admin: {
    label: 'ITYPLC HQ · Admin',
    bannerClass: 'bg-[#2a45e6]',
    bannerSide: 'right',
    accent: '#ffd27a',
    headline: ['Run ITYPLC from one ', 'secure', ' hub.'],
    blurb: 'Welcome back. Manage your portals, people and records in one place.',
  },
  zone: {
    label: 'ITYPLC · Zonal Manager',
    bannerClass: 'bg-[#d6168f]',
    bannerSide: 'left',
    accent: '#ffd27a',
    primary: '#d6168f',
    headline: ['Manage your ', 'zone', ', keep every participant moving.'],
  },
}