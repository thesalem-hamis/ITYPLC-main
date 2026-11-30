import { BooksPanel } from '@/features/publications/BooksPanel'
import { useAuth } from '@/lib/auth-context'

export default function ZoneBooksPage() {
  const { profile } = useAuth()
  return <BooksPanel isHq={false} zoneId={profile?.zone_id ?? null} />
}