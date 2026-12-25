import type { PagedResult } from '../types/common'
import type {
  AllReviewsQuery, ModeratedReviewDto, ModerationEntryDto, MyReviewDto, ReviewListDto, ReviewQuery, SaveReviewRequest,
} from '../types/reviews'
import { api, toQueryString } from './client'

// docs/api/reviews.md
const reviewsPath = (productId: number) => `/api/products/${productId}/reviews`

export const getReviews = (productId: number, query: ReviewQuery, signal?: AbortSignal) =>
  api<ReviewListDto>(`${reviewsPath(productId)}${toQueryString({ ...query })}`, { signal })

export const getMyReview = (productId: number, signal?: AbortSignal) =>
  api<MyReviewDto>(`${reviewsPath(productId)}/mine`, { signal })

export const saveMyReview = (productId: number, body: SaveReviewRequest) =>
  api<ModeratedReviewDto>(`${reviewsPath(productId)}/mine`, { method: 'PUT', body })

export const deleteMyReview = (productId: number) => api<void>(`${reviewsPath(productId)}/mine`, { method: 'DELETE' })

export const requestRecheck = (productId: number) =>
  api<ModeratedReviewDto>(`${reviewsPath(productId)}/mine/recheck`, { method: 'POST' })

// Admin
export const getAllReviews = (query: AllReviewsQuery, signal?: AbortSignal) =>
  api<PagedResult<ModeratedReviewDto>>(`/api/reviews${toQueryString({ ...query })}`, { signal })

export const setReviewVisibility = (id: number, isHidden: boolean, reason: string | null) =>
  api<ModeratedReviewDto>(`/api/reviews/${id}/visibility`, { method: 'PUT', body: { isHidden, reason } })

export const getModerationHistory = (id: number, signal?: AbortSignal) =>
  api<PagedResult<ModerationEntryDto>>(`/api/reviews/${id}/moderation-history?pageSize=100`, { signal })
