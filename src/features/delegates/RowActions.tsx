import { Copy, CreditCard, Ellipsis, Eye, Phone, Pencil } from 'lucide-react'
import { Link } from 'react-router-dom'

import { paths } from '@/app/router/paths'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import type { ParticipantRow } from '@/features/participants/api'
import { popupClass } from './FilterSelect'

export function RowActions({ row, onView, onEdit }: { row: ParticipantRow; onView: () => void; onEdit: (row: ParticipantRow) => void }) {
  const copy = (text: string) => void navigator.clipboard.writeText(text).catch(() => undefined)

  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant="ghost" size="icon" aria-label={`Actions for ${row.first_name} ${row.surname}`} />}>
        <Ellipsis aria-hidden />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className={`w-44 ${popupClass}`}>
        <DropdownMenuItem onClick={onView}>
          <Eye aria-hidden /> View details
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => onEdit(row)}>
          <Pencil aria-hidden /> Edit details
        </DropdownMenuItem>
        <DropdownMenuItem disabled={!row.email} onClick={() => copy(row.email ?? '')}>
          <Copy aria-hidden /> Copy email
        </DropdownMenuItem>
        <DropdownMenuItem disabled={!row.phone} onClick={() => copy(row.phone ?? '')}>
          <Phone aria-hidden /> Copy phone
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link to={paths.zone.payments} />}>
          <CreditCard aria-hidden /> Go to Payments
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
