import espeesLogo from '@/assets/espees.png'
import { cn } from '@/lib/utils'

interface EspeesAmountProps {
  value: number | string
  className?: string
  logoClassName?: string
}

/** The Espees logo in front of a figure, used like a currency symbol (so 1,000 reads as the symbol then 1,000). */
export function EspeesAmount({ value, className, logoClassName }: EspeesAmountProps) {
  const figure =
    typeof value === 'number'
      ? value.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
      : value
  return (
    <span className={cn('inline-flex items-center gap-1.5 tabular-nums', className)}>
      <img src={espeesLogo} alt="Espees" className={cn('size-[1.15em] shrink-0 object-contain', logoClassName)} />
      <span>{figure}</span>
    </span>
  )
}