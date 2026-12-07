import type { ParticipantFilters } from '../api'

export interface FilterState {
  search: string
  zone: string
  designation: string
  payment: ParticipantFilters['payment']
  kingspass: ParticipantFilters['kingspass']
  status: ParticipantFilters['status']
  source: ParticipantFilters['source']
  qr: ParticipantFilters['qr']
  toolsPass: ParticipantFilters['toolsPass']
  age: string
  from: string
  to: string
}

export const EMPTY_FILTERS: FilterState = {
  search: '',
  zone: 'all',
  designation: 'all',
  payment: 'all',
  kingspass: 'all',
  status: 'all',
  source: 'all',
  qr: 'all',
  toolsPass: 'all',
  age: 'all',
  from: '',
  to: '',
}

/** How many of the filters hidden behind "More Filters" are switched on. */
export const moreFilterCount = (f: FilterState) =>
  [f.status !== 'all', f.source !== 'all', f.qr !== 'all', f.toolsPass !== 'all', f.age !== 'all', f.from !== '', f.to !== ''].filter(Boolean).length

export const hasAnyFilter = (f: FilterState) => f.search.trim() !== '' || JSON.stringify({ ...f, search: '' }) !== JSON.stringify({ ...EMPTY_FILTERS, search: '' })

export const PAGE_SIZES = [10, 25, 50, 100] as const
