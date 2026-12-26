import { Eye, EyeOff, Store } from 'lucide-react'
import { ActionMenu } from '../../../components/ActionMenu'
import { ProductImage } from '../../../components/ProductImage'
import { StarRating } from '../../../components/StarRating'
import { formatDate } from '../../../lib/format'
import { reviewDate } from '../../../lib/reviewDate'
import type { ModeratedReviewDto } from '../../../types/reviews'
import { rowActionClass } from '../rowActionClass'
import { ReviewStatus } from './ReviewStatus'

interface Props {
  review: ModeratedReviewDto
  thumbnailUrl: string | null
  onView: () => void
  onHide: () => void
  onRestore: () => void
}

export function AdminReviewRow({ review, thumbnailUrl, onView, onHide, onRestore }: Props) {
  const { productName, authorName, comment, rating } = review
  const date = reviewDate(review)
  return (
    <tr>
      <td>
        <div className="flex items-center gap-3">
          <ProductImage thumbnail src={thumbnailUrl} alt="" className="size-10 shrink-0 rounded-control" />
          <span className="line-clamp-2 min-w-20 font-medium wrap-anywhere" title={productName}>{productName}</span>
        </div>
      </td>
      <td className="max-w-32 truncate" title={authorName}>{authorName}</td>
      <td className="max-w-64">
        <p className={`line-clamp-2 min-w-28 wrap-anywhere ${comment ? '' : 'text-ink-muted'}`}>{comment ?? 'No comment'}</p>
      </td>
      <td>
        <div className="flex items-center gap-1.5 whitespace-nowrap">
          <StarRating value={rating} className="size-3.5" />
          <span aria-hidden="true" className="font-medium tabular-nums">{rating}</span>
        </div>
      </td>
      <td className="text-ink-muted">
        <div className="min-w-24">
          {review.isEdited && 'Edited '}
          <time dateTime={date}>{formatDate(date)}</time>
        </div>
      </td>
      <td><ReviewStatus review={review} /></td>
      <td>
        <div className="flex items-center justify-end gap-1">
          <button type="button" aria-label={`View the review of ${productName} by ${authorName}`} onClick={onView} className={rowActionClass}>View</button>
          <ActionMenu
            label={`More actions for the review of ${productName} by ${authorName}`}
            actions={[
              { label: 'View in Store', icon: Store, to: `/products/${review.productSlug}` },
              ...(review.isHidden ? [{ label: 'Restore Review', icon: Eye, onClick: onRestore }] : []),
              ...(!review.isHidden || review.recheckRequestedAt ? [{ label: review.isHidden ? 'Keep Hidden' : 'Hide Review', icon: EyeOff, danger: true, onClick: onHide }] : []),
            ]}
          />
        </div>
      </td>
    </tr>
  )
}
