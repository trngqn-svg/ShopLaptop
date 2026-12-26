import { useState } from 'react'
import { ErrorState } from '../../../components/ErrorState'
import { SkeletonBar } from '../../../components/SkeletonBar'
import { useOrders } from '../../../hooks/useOrders'
import { errorMessage } from '../../../lib/problem'
import { ListFooter } from '../ListFooter'
import { OrderRows } from '../orders/OrderRows'
import { SectionCard } from '../SectionCard'

const PAGE_SIZE = 10

// Every order of one customer, cancelled ones too, newest first.
export function CustomerOrders({ userId }: { userId: string }) {
  const [page, setPage] = useState(1)
  const orders = useOrders({ all: true, userId, page, pageSize: PAGE_SIZE })

  const list = () => {
    if (orders.isPending) return <div role="status" className="animate-pulse motion-reduce:animate-none"><span className="sr-only">Loading orders…</span><SkeletonBar className="h-48 w-full" /></div>
    if (!orders.data) return <ErrorState compact title="We couldn’t load the orders" message={errorMessage(orders.error)} onRetry={() => orders.refetch()} retrying={orders.isFetching} />
    const { items, totalCount } = orders.data
    if (totalCount === 0) return <p className="text-sm text-ink-muted">This customer has not ordered yet.</p>
    return (
      <>
        <div aria-busy={orders.isPlaceholderData} className={`transition-opacity duration-150 ${orders.isPlaceholderData ? 'opacity-50' : ''}`}>
          <OrderRows orders={items} />
        </div>
        {totalCount > PAGE_SIZE && (
          <div className="border-t border-border pt-4">
            <ListFooter page={orders.data.page} pageSize={PAGE_SIZE} totalCount={totalCount} unit="orders" onChange={setPage} />
          </div>
        )}
      </>
    )
  }

  return <SectionCard title="Orders">{list()}</SectionCard>
}
