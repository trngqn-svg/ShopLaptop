import type { PagedResult } from './common'

// Mirrors the DTOs in docs/api/reviews.md.
export interface ReviewDto {
  id: number
  productId: number
  authorName: string
  rating: number
  comment: string | null
  isVerifiedPurchase: boolean
  isEdited: boolean
  createdAt: string
  updatedAt: string
}

// For the author and Admins only.
export interface ModeratedReviewDto extends ReviewDto {
  isHidden: boolean
  hiddenReason: string | null
  recheckRequestedAt: string | null
  productName: string
  productSlug: string
}

export interface ReviewListDto extends PagedResult<ReviewDto> {
  averageRating: number | null
  reviewCount: number
  ratingDistribution: Record<string, number> // keys "1" to "5"
}

export type ReviewBlock = 'OrderNotDelivered' | 'OrderCancelled' | 'NotPurchased'

export interface MyReviewDto {
  status: 'CanReview' | 'Reviewed' | 'NotEligible'
  reasonCode: ReviewBlock | null
  review: ModeratedReviewDto | null
}

export interface SaveReviewRequest {
  rating: number
  comment: string | null
}

export type ReviewSort = 'newest' | 'oldest' | 'rating_desc' | 'rating_asc'

export interface ReviewQuery {
  page?: number
  pageSize?: number
  rating?: number[]
  sort?: ReviewSort
}

export interface AllReviewsQuery {
  page?: number
  pageSize?: number
  isHidden?: boolean
  recheckRequested?: boolean
}

export interface ModerationEntryDto {
  id: number
  action: 'Hidden' | 'Restored' | 'RecheckRequested'
  reason: string | null
  actorName: string
  createdAt: string
}
