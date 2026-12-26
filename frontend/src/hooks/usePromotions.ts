import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getPromotions } from '../api/promotions'
import type { PromotionQuery } from '../types/promotions'

// Admin. staleTime 0: orders change the number of uses, so read it again on every visit.
export function usePromotions(query: PromotionQuery) {
  return useQuery({
    queryKey: ['promotions', query],
    queryFn: ({ signal }) => getPromotions(query, signal),
    placeholderData: keepPreviousData,
    staleTime: 0,
  })
}
