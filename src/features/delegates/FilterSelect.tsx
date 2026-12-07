import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { cn } from '@/lib/utils'

/** Popups render outside the zone layout, so they are kept light explicitly. */
export const popupClass = 'bg-white text-[#14172b]'

export interface Option {
  value: string
  label: string
}

interface FilterSelectProps {
  label: string
  value: string
  options: Option[]
  onChange: (value: string) => void
  className?: string
}

export function FilterSelect({ label, value, options, onChange, className }: FilterSelectProps) {
  return (
    // `items` lets the trigger show the option's label instead of its raw value
    <Select items={options} value={value} onValueChange={(next) => onChange(String(next))}>
      <SelectTrigger aria-label={label} className={cn('rounded-full bg-white', className)}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent className={popupClass} alignItemWithTrigger={false}>
        {options.map((option) => (
          <SelectItem key={option.value} value={option.value}>
            {option.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}
