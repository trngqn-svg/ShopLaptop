import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getAllReviews, getModerationHistory, getMyReview, getReviews } from '../api/reviews'
import type { ReviewQuery } from '../types/reviews'
import { useAuth } from './useAuth'

export function useReviews(productId: number, query: ReviewQuery) {
  return useQuery({
    queryKey: ['reviews', 'product', productId, query],
    queryFn: ({ signal }) => getReviews(productId, query, signal),
    placeholderData: keepPreviousData,
  })
}

// The user id is in the key, so one user's review never shows to the next.
export function useMyReview(productId: number) {
  const { user } = useAuth()
  return useQuery({
    queryKey: ['reviews', 'mine', user?.id, productId],
    queryFn: ({ signal }) => getMyReview(productId, signal),
    enabled: !!user,
  })
}

// Admin: every review, hidden ones included.
export function useAllReviews() {
  return useQuery({ queryKey: ['reviews', 'all'], queryFn: ({ signal }) => getAllReviews(signal) })
}

export function useModerationHistory(reviewId: number) {
  return useQuery({
    queryKey: ['reviews', 'history', reviewId],
    queryFn: ({ signal }) => getModerationHistory(reviewId, signal),
  })
}

// Any review write can change lists, totals and the stars on product cards.
export function useReviewMutation<T>(mutationFn: (input: T) => Promise<unknown>, onDone?: () => void) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['product'] })
      await queryClient.invalidateQueries({ queryKey: ['reviews'] })
      onDone?.()
    },
  })
}
