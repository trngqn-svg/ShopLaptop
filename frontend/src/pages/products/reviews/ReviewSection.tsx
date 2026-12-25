import { useState } from 'react'
import { EmptyState } from '../../../components/EmptyState'
import { ErrorState } from '../../../components/ErrorState'
import { LoadingState } from '../../../components/LoadingState'
import { Pagination } from '../../../components/Pagination'
import { SelectField } from '../../../components/SelectField'
import { useReviews } from '../../../hooks/useReviews'
import type { ReviewSort } from '../../../types/reviews'
import { MyReview } from './MyReview'
import { RatingSummary } from './RatingSummary'
import { ReviewItem } from './ReviewItem'

const PAGE_SIZE = 10
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'rating_desc', label: 'Highest rating' },
  { value: 'rating_asc', label: 'Lowest rating' },
]

export function ReviewSection({ productId }: { productId: number }) {
  const [rating, setRating] = useState<number[]>([])
  const [sort, setSort] = useState<ReviewSort>('newest')
  const [page, setPage] = useState(1)
  const reviews = useReviews(productId, { page, pageSize: PAGE_SIZE, rating, sort })

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="flex flex-col gap-6">
      <h2 id="reviews-heading" className="text-2xl font-bold">Reviews</h2>
      <MyReview productId={productId} />
      {reviews.isPending ? (
        <LoadingState label="Loading reviews…" />
      ) : reviews.isError ? (
        <ErrorState title="We couldn’t load the reviews" message={reviews.error.message} onRetry={() => reviews.refetch()} retrying={reviews.isFetching} />
      ) : reviews.data.reviewCount === 0 ? (
        <EmptyState title="No reviews yet" />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
          <RatingSummary data={reviews.data} selected={rating} onSelect={(next) => { setRating(next); setPage(1) }} />
          <div className="flex min-w-0 flex-col gap-4">
            <SelectField id="review-sort" label="Sort by" className="self-end" options={SORT_OPTIONS} value={sort} onChange={(e) => { setSort(e.target.value as ReviewSort); setPage(1) }} />
            {reviews.data.items.length === 0 ? (
              <EmptyState title="No reviews with this rating" />
            ) : (
              <ul className="divide-y divide-border rounded-card bg-surface px-6 shadow-card">
                {reviews.data.items.map((r) => <ReviewItem key={r.id} review={r} />)}
              </ul>
            )}
            <Pagination page={reviews.data.page} pageSize={PAGE_SIZE} totalCount={reviews.data.totalCount} onChange={setPage} scrollToTop={false} />
          </div>
        </div>
      )}
    </section>
  )
}
