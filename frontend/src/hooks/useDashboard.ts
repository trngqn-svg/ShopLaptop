import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getDashboard } from '../api/dashboard'
import type { PeriodDays } from '../types/common'

export function useDashboard(days: PeriodDays) {
  return useQuery({
    queryKey: ['dashboard', days],
    queryFn: ({ signal }) => getDashboard(days, signal),
    placeholderData: keepPreviousData, // keep the old period on screen while the next one loads
    staleTime: 0, // orders, reviews and stock all change these numbers, so read them again on every visit
  })
}
