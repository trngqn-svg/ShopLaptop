import type { ReviewDto } from '../types/reviews'

// The date an admin sees for a review: its last edit, or when it was written.
export const reviewDate = (review: ReviewDto) => (review.isEdited ? review.updatedAt : review.createdAt)
