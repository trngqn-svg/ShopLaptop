import { useSearchParams } from 'react-router'
import { EmptyState } from '../../../components/EmptyState'
import { ErrorState } from '../../../components/ErrorState'
import { FilterTabs } from '../../../components/FilterTabs'
import { useAllReviews } from '../../../hooks/useReviews'
import { errorMessage } from '../../../lib/problem'
import type { AllReviewsQuery } from '../../../types/reviews'
import { AdminPageHeader } from '../AdminPageHeader'
import { DataTable, type Column } from '../DataTable'
import { ListFooter } from '../ListFooter'
import { TableSkeleton } from '../TableSkeleton'
import { AdminReviewRow } from './AdminReviewRow'

const FILTERS: { key: string; label: string; query: AllReviewsQuery }[] = [
  { key: '', label: 'All reviews', query: {} },
  { key: 'recheck', label: 'Waiting for a recheck', query: { recheckRequested: true } },
  { key: 'hidden', label: 'Hidden', query: { isHidden: true } },
  { key: 'public', label: 'Public', query: { isHidden: false } },
]
const COLUMNS: Column[] = [{ label: 'Product' }, { label: 'Review' }, { label: 'Status' }, { label: 'Actions', align: 'right' }]

const searchFor = (key: string, page = 1) => new URLSearchParams({ ...(key && { show: key }), ...(page > 1 && { page: String(page) }) }).toString()

export function AdminReviewsPage() {
  const [params, setParams] = useSearchParams()
  const filter = FILTERS.find((f) => f.key === params.get('show')) ?? FILTERS[0]
  const page = Math.max(1, Math.floor(Number(params.get('page'))) || 1)
  const reviews = useAllReviews({ ...filter.query, page, pageSize: 20 })

  const table = () => {
    if (reviews.isPending) return <TableSkeleton columns={COLUMNS} />
    if (!reviews.data)
      return <ErrorState title="We couldn’t load the reviews" message={errorMessage(reviews.error)} onRetry={() => reviews.refetch()} retrying={reviews.isFetching} />
    if (reviews.data.items.length === 0) return reviews.isPlaceholderData ? <TableSkeleton columns={COLUMNS} /> : <EmptyState title="No reviews here" />
    return (
      <>
        <DataTable columns={COLUMNS} busy={reviews.isPlaceholderData}>
          {reviews.data.items.map((r) => <AdminReviewRow key={r.id} review={r} />)}
        </DataTable>
        <ListFooter page={reviews.data.page} pageSize={reviews.data.pageSize} totalCount={reviews.data.totalCount} onChange={(p) => setParams(searchFor(filter.key, p))} />
      </>
    )
  }

  return (
    <section className="flex flex-col gap-6">
      <AdminPageHeader title="Reviews" description="Hide reviews that break the rules, and answer recheck requests." />
      <FilterTabs label="Review groups" tabs={FILTERS.map((f) => ({ label: f.label, search: searchFor(f.key), selected: f === filter }))} />
      {table()}
    </section>
  )
}
