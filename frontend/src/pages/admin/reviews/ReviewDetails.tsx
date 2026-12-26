import { X } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '../../../components/Button'
import { ProductImage } from '../../../components/ProductImage'
import { ReviewLabels } from '../../../components/ReviewLabels'
import { StarRating } from '../../../components/StarRating'
import { formatDate } from '../../../lib/format'
import type { ModeratedReviewDto } from '../../../types/reviews'
import { DetailList } from '../DetailList'
import { ModerationHistory } from './ModerationHistory'
import { ReviewStatus } from './ReviewStatus'

interface Props {
  review: ModeratedReviewDto
  thumbnailUrl: string | null
  titleId: string
  textId: string
  onHide: () => void
  onRestore: () => void
  onClose: () => void
}

// Everything about one review. Read-only: an admin decides whether it is public, never what it says.
export function ReviewDetails({ review, thumbnailUrl, titleId, textId, onHide, onRestore, onClose }: Props) {
  const { isHidden, hiddenReason, recheckRequestedAt } = review
  return (
    <div className="flex flex-col gap-5 p-6">
      <div className="flex items-start justify-between gap-4">
        <h2 id={titleId} className="text-lg font-semibold">Review Details</h2>
        <button type="button" aria-label="Close" title="Close" onClick={onClose} className="-m-2 cursor-pointer rounded-control p-2 text-ink-muted transition-colors duration-150 hover:bg-canvas hover:text-ink">
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
      <div className="flex items-center gap-3">
        <ProductImage thumbnail src={thumbnailUrl} alt="" className="size-12 shrink-0 rounded-control" />
        <Link to={`/products/${review.productSlug}`} className="rounded-control font-medium wrap-anywhere transition-colors duration-150 hover:text-primary">{review.productName}</Link>
      </div>
      <div id={textId} className="flex flex-col gap-2 rounded-card bg-canvas p-4 text-sm">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-medium wrap-anywhere">{review.authorName}</span>
          <span className="inline-flex items-center gap-1.5"><StarRating value={review.rating} /><span aria-hidden="true" className="font-medium">{review.rating}</span></span>
        </div>
        <ReviewLabels review={review} />
        <p className={`wrap-anywhere whitespace-pre-line ${review.comment ? '' : 'text-ink-muted'}`}>{review.comment ?? 'No comment'}</p>
      </div>
      <DetailList
        rows={[
          ['Status', <ReviewStatus key="status" review={review} />],
          ...(hiddenReason ? [['Reason for hiding', hiddenReason] as [string, string]] : []),
          ...(recheckRequestedAt ? [['Recheck requested', formatDate(recheckRequestedAt)] as [string, string]] : []),
        ]}
      />
      <section aria-label="Moderation history" className="flex flex-col gap-3">
        <h3 className="text-sm font-semibold">Moderation History</h3>
        <ModerationHistory reviewId={review.id} />
      </section>
      <div className="flex flex-wrap justify-end gap-3 border-t border-border pt-5">
        {(!isHidden || recheckRequestedAt) && <Button variant={isHidden ? 'secondary' : 'danger'} onClick={onHide}>{isHidden ? 'Keep Hidden' : 'Hide Review'}</Button>}
        {isHidden && <Button onClick={onRestore}>Restore Review</Button>}
      </div>
    </div>
  )
}
