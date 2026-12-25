import { BadgeCheck } from 'lucide-react'
import { formatDate } from '../lib/format'
import type { ReviewDto } from '../types/reviews'

// Date, "Verified purchase" and "Edited", the same wherever a review is shown.
export function ReviewLabels({ review }: { review: ReviewDto }) {
  return (
    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-ink-muted">
      <time dateTime={review.createdAt}>{formatDate(review.createdAt)}</time>
      {review.isVerifiedPurchase && (
        <span className="inline-flex items-center gap-1 font-medium text-success">
          <BadgeCheck aria-hidden="true" className="size-4" /> Verified purchase
        </span>
      )}
      {review.isEdited && <span title={`Edited ${formatDate(review.updatedAt)}`}>Edited</span>}
    </p>
  )
}
