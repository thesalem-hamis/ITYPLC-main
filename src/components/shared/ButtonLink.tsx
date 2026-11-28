import { cva, type VariantProps } from 'class-variance-authority'
import { Link, type LinkProps } from 'react-router-dom'
import { cn } from '@/lib/utils'

const buttonStyles = cva(
  'inline-flex items-center justify-center rounded-full px-6 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground hover:bg-primary/90',
        glass: 'border border-white/70 bg-white/50 text-foreground backdrop-blur-md hover:bg-white/80',
      },
      size: {
        default: '',
        compact: 'px-4 py-2',
      },
    },
    defaultVariants: { variant: 'primary', size: 'default' },
  },
)

type ButtonLinkProps = LinkProps & VariantProps<typeof buttonStyles>

export function ButtonLink({ variant, size, className, ...props }: ButtonLinkProps) {
  return <Link className={cn(buttonStyles({ variant, size }), className)} {...props} />
}