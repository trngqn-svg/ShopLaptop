import { MessageSquare, SearchX } from 'lucide-react'
import { useState } from 'react'
import { Button } from '../../../components/Button'
import { EmptyState } from '../../../components/EmptyState'
import { ErrorState } from '../../../components/ErrorState'
import { FilterTabs } from '../../../components/FilterTabs'
import { useAllProducts } from '../../../hooks/useProducts'
import { errorMessage } from '../../../lib/problem'
import { AdminPageHeader } from '../AdminPageHeader'
import { DataTable, type Column } from '../DataTable'
import { ListFooter } from '../ListFooter'
import { TableSkeleton } from '../TableSkeleton'
import { AdminReviewRow } from './AdminReviewRow'
import { ReviewDialogs, type ReviewAction } from './ReviewDialogs'
import { ReviewFilters } from './ReviewFilters'
import { useAdminReviews } from './useAdminReviews'

const COLUMNS: Column[] = [
  { label: 'Product' },
  { label: 'Customer' },
  { label: 'Review' },
  { label: 'Rating' },
  { label: 'Date' },
  { label: 'Status' },
  { label: 'Actions', align: 'right' },
]

export function AdminReviewsPage() {
  const list = useAdminReviews()
  const { reviews } = list
  const products = useAllProducts() // reviews carry no picture
  const [viewedId, setViewedId] = useState<number | null>(null)
  const [acting, setActing] = useState<{ action: ReviewAction; id: number } | null>(null)
  const thumbnailOf = (productId: number) => products.data?.find((p) => p.id === productId)?.thumbnailUrl ?? null
  const act = (action: ReviewAction, id: number) => setActing({ action, id })

  const table = () => {
    if (reviews.isPending) return <TableSkeleton columns={COLUMNS} wide />
    if (!reviews.data)
      return <ErrorState title="We couldn’t load the reviews" message={errorMessage(reviews.error)} onRetry={() => reviews.refetch()} retrying={reviews.isFetching} />
    if (list.totalCount === 0)
      return list.isFiltered ? (
        <EmptyState neutral icon={SearchX} title="No matching reviews found." message="Try another search or rating." action={<Button variant="secondary" onClick={list.clear}>Clear filters</Button>} />
      ) : (
        <EmptyState neutral icon={MessageSquare} title={list.emptyTitle} message="Reviews that belong here will show up automatically." />
      )
    return (
      <>
        <DataTable columns={COLUMNS} wide>
          {list.rows.map((r) => (
            <AdminReviewRow key={r.id} review={r} thumbnailUrl={thumbnailOf(r.productId)} onView={() => setViewedId(r.id)} onHide={() => act('hide', r.id)} onRestore={() => act('restore', r.id)} />
          ))}
        </DataTable>
        <ListFooter
          page={list.page}
          pageSize={list.pageSize}
          totalCount={list.totalCount}
          unit={list.totalCount === 1 ? 'review' : 'reviews'}
          onChange={(page) => list.set({ page: String(page) })}
          onPageSize={(size) => list.set({ pageSize: String(size) })}
        />
      </>
    )
  }

  return (
    <section className="flex flex-col gap-6">
      <AdminPageHeader title="Reviews" description="Moderate customer reviews and manage recheck requests." />
      <div className="flex flex-col gap-4">
        <FilterTabs label="Review groups" tabs={list.tabs} />
        <ReviewFilters filters={list.filters} onChange={list.set} />
        {table()}
      </div>
      <ReviewDialogs
        viewed={list.all.find((r) => r.id === viewedId)}
        target={list.all.find((r) => r.id === acting?.id)}
        action={acting?.action ?? null}
        thumbnailOf={thumbnailOf}
        onAct={act}
        onCloseAction={() => setActing(null)}
        onCloseDetails={() => setViewedId(null)}
      />
    </section>
  )
}
