import { deleteMyReview, requestRecheck } from '../../../api/reviews'
import { Button } from '../../../components/Button'
import { ErrorState } from '../../../components/ErrorState'
import { ReviewLabels } from '../../../components/ReviewLabels'
import { StarRating } from '../../../components/StarRating'
import { useReviewMutation } from '../../../hooks/useReviews'
import { errorMessage } from '../../../lib/problem'
import type { ModeratedReviewDto } from '../../../types/reviews'

export function OwnReview({ review, onEdit }: { review: ModeratedReviewDto; onEdit: () => void }) {
  const remove = useReviewMutation(() => deleteMyReview(review.productId))
  const recheck = useReviewMutation(() => requestRecheck(review.productId))
  const error = remove.error ?? recheck.error

  return (
    <div className="flex flex-col gap-3 rounded-card bg-surface p-6 shadow-card">
      <div className="flex flex-wrap items-center gap-3">
        <h3 className="text-lg font-semibold">Your review</h3>
        <StarRating value={review.rating} />
      </div>
      <ReviewLabels review={review} />
      {review.comment && <p className="wrap-anywhere whitespace-pre-line">{review.comment}</p>}
      {review.isHidden && (
        <div className="flex flex-col items-start gap-2 rounded-control bg-danger-soft p-4 text-sm">
          <p className="font-medium text-danger">This review is hidden. Only you and the shop can see it.</p>
          <p className="wrap-anywhere">Reason: {review.hiddenReason}</p>
          {review.recheckRequestedAt ? (
            <p>You asked us to check it again. It stays hidden until we do.</p>
          ) : (
            <Button variant="secondary" disabled={recheck.isPending} onClick={() => recheck.mutate(undefined)}>Ask to check it again</Button>
          )}
        </div>
      )}
      {error && <ErrorState title={errorMessage(error)} />}
      <div className="flex gap-3">
        <Button variant="secondary" onClick={onEdit}>Edit</Button>
        <Button variant="dangerGhost" disabled={remove.isPending} onClick={() => confirm('Delete your review?') && remove.mutate(undefined)}>Delete</Button>
      </div>
    </div>
  )
}
