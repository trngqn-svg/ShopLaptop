import { Eye, EyeOff, History, Store } from 'lucide-react'
import { useState } from 'react'
import { setReviewVisibility } from '../../../api/reviews'
import { ActionMenu } from '../../../components/ActionMenu'
import { ReviewLabels } from '../../../components/ReviewLabels'
import { StarRating } from '../../../components/StarRating'
import { StatusBadge } from '../../../components/StatusBadge'
import { useAdminMutation } from '../../../hooks/useAdminMutation'
import type { ModeratedReviewDto } from '../../../types/reviews'
import { HideReviewForm } from './HideReviewForm'
import { ModerationHistory } from './ModerationHistory'

export function AdminReviewRow({ review }: { review: ModeratedReviewDto }) {
  const [hiding, setHiding] = useState(false)
  const [showHistory, setShowHistory] = useState(false)
  const restore = useAdminMutation({
    send: () => setReviewVisibility(review.id, false, null),
    refresh: ['reviews', 'products', 'product'], // restoring changes the stars on product cards
    done: () => 'The review is public again',
    failed: 'We couldn’t restore the review',
  })

  return (
    <>
      <tr className="align-top">
        <td className="font-medium">{review.productName}</td>
        <td>
          <div className="flex max-w-xl flex-col gap-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <StarRating value={review.rating} />
              <span className="font-medium">{review.authorName}</span>
            </div>
            <ReviewLabels review={review} />
            {review.comment && <p className="wrap-anywhere whitespace-pre-line">{review.comment}</p>}
            {review.hiddenReason && <p className="wrap-anywhere text-ink-muted">Hidden because: {review.hiddenReason}</p>}
          </div>
        </td>
        <td>
          <div className="flex flex-col items-start gap-1">
            <StatusBadge tone={review.isHidden ? 'neutral' : 'success'}>{review.isHidden ? 'Hidden' : 'Public'}</StatusBadge>
            {review.recheckRequestedAt && <StatusBadge tone="warning">Recheck requested</StatusBadge>}
          </div>
        </td>
        <td className="text-right">
          <ActionMenu
            label={`Actions for the review by ${review.authorName} of ${review.productName}`}
            actions={[
              { label: 'View in Store', icon: Store, to: `/products/${review.productSlug}` },
              { label: showHistory ? 'Close History' : 'History', icon: History, onClick: () => setShowHistory(!showHistory) },
              ...(review.isHidden ? [{ label: 'Restore', icon: Eye, disabled: restore.isPending, onClick: () => restore.mutate() }] : []),
              ...(!review.isHidden || review.recheckRequestedAt ? [{ label: review.isHidden ? 'Keep Hidden' : 'Hide Review', icon: EyeOff, danger: true, onClick: () => setHiding(true) }] : []),
            ]}
          />
        </td>
      </tr>
      {(hiding || showHistory) && (
        <tr>
          <td colSpan={4}>
            <div className="flex max-w-xl flex-col gap-4">
              {hiding && <HideReviewForm reviewId={review.id} onClose={() => setHiding(false)} />}
              {showHistory && <ModerationHistory reviewId={review.id} />}
            </div>
          </td>
        </tr>
      )}
    </>
  )
}
