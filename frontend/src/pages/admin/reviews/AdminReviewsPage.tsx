import { useState } from 'react'
import { EmptyState } from '../../../components/EmptyState'
import { ErrorState } from '../../../components/ErrorState'
import { LoadingState } from '../../../components/LoadingState'
import { Pagination } from '../../../components/Pagination'
import { SelectField } from '../../../components/SelectField'
import { useAllReviews } from '../../../hooks/useReviews'
import type { AllReviewsQuery } from '../../../types/reviews'
import { AdminReviewItem } from './AdminReviewItem'

const FILTERS: Record<string, AllReviewsQuery> = {
  all: {},
  recheck: { recheckRequested: true },
  hidden: { isHidden: true },
  public: { isHidden: false },
}
const FILTER_OPTIONS = [
  { value: 'all', label: 'All reviews' },
  { value: 'recheck', label: 'Waiting for a recheck' },
  { value: 'hidden', label: 'Hidden' },
  { value: 'public', label: 'Public' },
]

export function AdminReviewsPage() {
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const reviews = useAllReviews({ ...FILTERS[filter], page, pageSize: 20 })

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Reviews</h1>
        <SelectField id="review-filter" label="Show" options={FILTER_OPTIONS} value={filter} onChange={(e) => { setFilter(e.target.value); setPage(1) }} />
      </div>
      {reviews.isPending ? (
        <LoadingState />
      ) : reviews.isError ? (
        <ErrorState title="We couldn’t load the reviews" message={reviews.error.message} onRetry={() => reviews.refetch()} retrying={reviews.isFetching} />
      ) : reviews.data.items.length === 0 ? (
        <EmptyState title="No reviews here" />
      ) : (
        <>
          <ul className="flex flex-col gap-4">
            {reviews.data.items.map((r) => <AdminReviewItem key={r.id} review={r} />)}
          </ul>
          <Pagination page={reviews.data.page} pageSize={reviews.data.pageSize} totalCount={reviews.data.totalCount} onChange={setPage} />
        </>
      )}
    </section>
  )
}
