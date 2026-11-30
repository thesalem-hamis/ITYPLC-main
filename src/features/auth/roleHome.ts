import { paths } from '@/app/router/paths'
import type { AppRole } from '@/types/domain'

export function roleHome(role: AppRole): string {
  return role === 'hq_admin' ? paths.admin.root : paths.zone.root
}