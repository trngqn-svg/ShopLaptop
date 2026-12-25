import { useState } from 'react'
import { Link } from 'react-router'
import { setReviewVisibility } from '../../../api/reviews'
import { Button } from '../../../components/Button'
import { ErrorState } from '../../../components/ErrorState'
import { ReviewLabels } from '../../../components/ReviewLabels'
import { StarRating } from '../../../components/StarRating'
import { useReviewMutation } from '../../../hooks/useReviews'
import { errorMessage } from '../../../lib/problem'
import type { ModeratedReviewDto } from '../../../types/reviews'
import { HideReviewForm } from './HideReviewForm'
import { ModerationHistory } from './ModerationHistory'

export function AdminReviewItem({ review }: { review: ModeratedReviewDto }) {
  const [hiding, setHiding] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const restore = useReviewMutation(() => setReviewVisibility(review.id, false, null))

  return (
    <li className="flex flex-col gap-3 rounded-card bg-surface p-6 shadow-card">
      <div className="flex flex-wrap items-center gap-3">
        <Link to={`/products/${review.productSlug}`} className="font-medium text-primary hover:underline">{review.productName}</Link>
        <StarRating value={review.rating} />
        <span className="text-sm">{review.authorName}</span>
        <span className={`text-sm font-medium ${review.isHidden ? 'text-danger' : 'text-success'}`}>{review.isHidden ? 'Hidden' : 'Public'}</span>
        {review.recheckRequestedAt && <span className="text-sm font-medium text-warning">Recheck requested</span>}
      </div>
      <ReviewLabels review={review} />
      {review.comment && <p className="wrap-anywhere whitespace-pre-line">{review.comment}</p>}
      {review.hiddenReason && <p className="wrap-anywhere text-sm text-ink-muted">Hidden because: {review.hiddenReason}</p>}
      {restore.error && <ErrorState title={errorMessage(restore.error)} />}
      {hiding ? (
        <HideReviewForm reviewId={review.id} onClose={() => setHiding(false)} />
      ) : (
        <div className="flex flex-wrap gap-3">
          {review.isHidden && <Button variant="secondary" disabled={restore.isPending} onClick={() => restore.mutate(undefined)}>Restore</Button>}
          {(!review.isHidden || review.recheckRequestedAt) && (
            <Button variant="dangerGhost" onClick={() => setHiding(true)}>{review.isHidden ? 'Keep hidden' : 'Hide'}</Button>
          )}
          <Button variant="ghost" aria-expanded={showHistory} onClick={() => setShowHistory(!showHistory)}>History</Button>
        </div>
      )}
      {showHistory && <ModerationHistory reviewId={review.id} />}
    </li>
  )
}
