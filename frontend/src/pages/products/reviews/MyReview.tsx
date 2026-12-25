import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { ErrorState } from '../../../components/ErrorState'
import { useAuth } from '../../../hooks/useAuth'
import { useMyReview } from '../../../hooks/useReviews'
import type { ReviewBlock } from '../../../types/reviews'
import { OwnReview } from './OwnReview'
import { ReviewForm } from './ReviewForm'

const BLOCK_MESSAGES: Record<ReviewBlock, string> = {
  NotPurchased: 'Only customers who bought this laptop here can review it.',
  OrderNotDelivered: 'You can review this laptop once your order is delivered.',
  OrderCancelled: 'Your order for this laptop was cancelled, so it cannot be reviewed.',
}

// What the visitor can do about their own review: log in, wait, write, or manage it.
export function MyReview({ productId }: { productId: number }) {
  const { user, status } = useAuth()
  const location = useLocation()
  const mine = useMyReview(productId)
  const [editing, setEditing] = useState(false)

  if (status === 'restoring') return null
  if (!user)
    return (
      <p className="text-sm text-ink-muted">
        Bought this laptop?{' '}
        <Link to={`/login?next=${encodeURIComponent(location.pathname)}`} className="font-medium text-primary underline">Log in</Link> to write a review.
      </p>
    )
  if (mine.isPending) return null
  if (mine.isError)
    return <ErrorState title="We couldn’t load your review" message={mine.error.message} onRetry={() => mine.refetch()} retrying={mine.isFetching} />

  const { reasonCode, review } = mine.data
  if (reasonCode) return <p className="text-sm text-ink-muted">{BLOCK_MESSAGES[reasonCode]}</p>
  if (review && !editing) return <OwnReview review={review} onEdit={() => setEditing(true)} />
  return (
    <ReviewForm productId={productId} review={review} onDone={() => setEditing(false)} onCancel={review ? () => setEditing(false) : undefined} />
  )
}
