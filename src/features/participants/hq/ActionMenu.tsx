import { Menu } from '@base-ui/react/menu'
import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

export interface MenuAction {
  label: string
  icon?: LucideIcon
  onSelect: () => void
  disabled?: boolean
  destructive?: boolean
}

interface Props {
  /** Accessible name for the trigger button */
  label: string
  trigger: ReactNode
  triggerClassName: string
  actions: MenuAction[]
  align?: 'start' | 'end'
  disabled?: boolean
}

/** A small dropdown menu built on Base UI: keyboard, focus and screen-reader behaviour come with it. */
export function ActionMenu({ label, trigger, triggerClassName, actions, align = 'end', disabled }: Props) {
  return (
    <Menu.Root>
      <Menu.Trigger aria-label={label} disabled={disabled} className={triggerClassName}>
        {trigger}
      </Menu.Trigger>
      <Menu.Portal>
        <Menu.Positioner sideOffset={6} align={align} className="z-50">
          <Menu.Popup className="min-w-48 rounded-2xl border border-border bg-white p-1.5 text-sm shadow-lg outline-none">
            {actions.map((action) => {
              const Icon = action.icon
              return (
                <Menu.Item
                  key={action.label}
                  disabled={action.disabled}
                  onClick={action.onSelect}
                  className={cn(
                    'flex cursor-pointer items-center gap-2.5 rounded-xl px-3 py-2 font-medium outline-none select-none data-[disabled]:cursor-not-allowed data-[disabled]:opacity-50 data-[highlighted]:bg-muted',
                    action.destructive && 'text-destructive data-[highlighted]:bg-destructive/5',
                  )}
                >
                  {Icon ? <Icon aria-hidden className="size-4 shrink-0" /> : null}
                  {action.label}
                </Menu.Item>
              )
            })}
          </Menu.Popup>
        </Menu.Positioner>
      </Menu.Portal>
    </Menu.Root>
  )
}
