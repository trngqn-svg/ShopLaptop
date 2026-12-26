import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getAiInsights } from '../api/aiInsights'
import type { PeriodDays } from '../types/common'

export function useAiInsights(days: PeriodDays) {
  return useQuery({
    queryKey: ['ai-insights', days],
    queryFn: ({ signal }) => getAiInsights(days, signal),
    placeholderData: keepPreviousData, // keep the old period on screen while the next one loads
    staleTime: 0, // visitors chat all the time, so read the numbers again on every visit
  })
}
