import { useQuery } from '@tanstack/react-query'
import { GlassCard } from '@/components/shared/GlassCard'
import { useZones } from '@/features/registration/useZones'
import { fetchStaff } from './api'

export function StaffList() {
  const staff = useQuery({ queryKey: ['staff'], queryFn: fetchStaff })
  const zones = useZones()
  const zoneNames = new Map(zones.data?.map((zone) => [zone.id, zone.name]))

  return (
    <GlassCard className="p-0">
      <h2 className="px-6 pt-6 text-xl font-bold">Staff accounts</h2>
      {staff.isPending ? <p className="px-6 py-4 text-muted-foreground">Loading…</p> : null}
      {staff.isError ? <p role="alert" className="px-6 py-4 text-destructive">The staff list could not be loaded.</p> : null}
      {staff.data && staff.data.length === 0 ? <p className="px-6 py-4 text-muted-foreground">No staff accounts yet.</p> : null}
      {staff.data && staff.data.length > 0 ? (
        <div className="overflow-x-auto px-2 pb-4">
          <table className="w-full text-left text-sm">
            <thead className="text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Name</th>
                <th scope="col" className="px-4 py-3 font-medium">Role</th>
                <th scope="col" className="px-4 py-3 font-medium">Zone</th>
              </tr>
            </thead>
            <tbody>
              {staff.data.map((member) => (
                <tr key={member.id} className="border-t border-border">
                  <td className="px-4 py-3 font-medium">{member.full_name}</td>
                  <td className="px-4 py-3">{member.role === 'hq_admin' ? 'HQ administrator' : 'Zone staff'}</td>
                  <td className="px-4 py-3">{member.zone_id === null ? 'All zones' : (zoneNames.get(member.zone_id) ?? '…')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </GlassCard>
  )
}
