import { Copy, CreditCard, Ellipsis, Eye, Pencil, Phone, Undo2 } from 'lucide-react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/router/paths'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { popupClass } from '@/features/delegates/FilterSelect'
import type { ParticipantRow } from '@/features/participants/api'

interface HqRowActionsProps {
  row: ParticipantRow
  onView: () => void
  onReverse: () => void
  onEditDesignation?: () => void
}

export function HqRowActions({ row, onView, onReverse, onEditDesignation }: HqRowActionsProps) {
  const copy = (text: string) => void navigator.clipboard.writeText(text).catch(() => undefined)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={`Actions for ${row.first_name} ${row.surname}`} />}>
        <Ellipsis aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={`w-48 ${popupClass}`}>
        <DropdownMenuItem onClick={onView}>
          <Eye aria-hidden /> View details
        </DropdownMenuItem>
        <DropdownMenuItem disabled={!row.email} onClick={() => copy(row.email ?? '')}>
          <Copy aria-hidden /> Copy email
        </DropdownMenuItem>
        <DropdownMenuItem disabled={!row.phone} onClick={() => copy(row.phone ?? '')}>
          <Phone aria-hidden /> Copy phone
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link to={paths.admin.payments} />}>
          <CreditCard aria-hidden /> Go to Payments
        </DropdownMenuItem>
        {onEditDesignation ? (
          <DropdownMenuItem onClick={onEditDesignation}>
            <Pencil aria-hidden /> Edit designation
          </DropdownMenuItem>
        ) : null}
        {row.payment_status === 'paid' ? (
          <DropdownMenuItem onClick={onReverse} className="text-destructive">
            <Undo2 aria-hidden /> Reverse payment
          </DropdownMenuItem>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
