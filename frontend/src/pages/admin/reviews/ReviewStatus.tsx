import { StatusBadge } from '../../../components/StatusBadge'
import type { ModeratedReviewDto } from '../../../types/reviews'

// Visibility and the recheck request are two separate facts, so each has its own badge.
export function ReviewStatus({ review }: { review: ModeratedReviewDto }) {
  return (
    <div className="flex flex-wrap items-center gap-1">
      <StatusBadge tone={review.isHidden ? 'neutral' : 'success'}>{review.isHidden ? 'Hidden' : 'Public'}</StatusBadge>
      {review.recheckRequestedAt && <StatusBadge tone="warning">Recheck Requested</StatusBadge>}
    </div>
  )
}
