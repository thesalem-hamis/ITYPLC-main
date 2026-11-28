import { useQuery } from '@tanstack/react-query'
import { fetchZones } from './api'

export function useZones() {
  return useQuery({ queryKey: ['zones'], queryFn: fetchZones, staleTime: Infinity })
}
