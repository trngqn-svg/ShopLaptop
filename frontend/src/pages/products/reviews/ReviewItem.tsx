import { ReviewLabels } from '../../../components/ReviewLabels'
import { StarRating } from '../../../components/StarRating'
import type { ReviewDto } from '../../../types/reviews'

export function ReviewItem({ review }: { review: ReviewDto }) {
  return (
    <li className="flex flex-col gap-2 py-4">
      <div className="flex flex-wrap items-center gap-3">
        <span className="font-semibold">{review.authorName}</span>
        <StarRating value={review.rating} />
      </div>
      <ReviewLabels review={review} />
      {review.comment && <p className="wrap-anywhere whitespace-pre-line">{review.comment}</p>}
    </li>
  )
}
