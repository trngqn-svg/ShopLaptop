import { ArrowRight, Package, PackageSearch } from 'lucide-react'
import { Link, Navigate } from 'react-router'
import { buttonClass } from '../../components/buttonClass'
import { EmptyState } from '../../components/EmptyState'
import { ErrorState } from '../../components/ErrorState'
import { Pagination } from '../../components/Pagination'
import { orderFilterSearch, useOrderFilters } from '../../hooks/useOrderFilters'
import { useOrders } from '../../hooks/useOrders'
import { errorMessage } from '../../lib/problem'
import { OrderCard } from './OrderCard'
import { OrderListSkeleton } from './OrderListSkeleton'
import { OrderStatusTabs } from './OrderStatusTabs'

const PAGE_SIZE = 5 // each card also reads its own order, so keep pages short

export function MyOrdersPage() {
  const { page, status, go } = useOrderFilters()
  const orders = useOrders({ page, pageSize: PAGE_SIZE, status })

  const list = () => {
    if (orders.isPending) return <OrderListSkeleton />
    if (orders.isError)
      return <ErrorState title="We couldn’t load your orders" message={errorMessage(orders.error)} onRetry={() => orders.refetch()} retrying={orders.isFetching} />

    const { items, totalCount } = orders.data
    if (items.length === 0) {
      if (orders.isPlaceholderData) return <OrderListSkeleton /> // the previous filter was empty; this one is still loading
      if (page > 1) return <Navigate to={{ search: orderFilterSearch(status) }} replace />
      return status ? (
        <EmptyState icon={PackageSearch} title="No orders found for this status" action={<Link to="/orders" className={buttonClass('secondary')}>Show all orders</Link>} />
      ) : (
        <EmptyState
          icon={Package}
          title="No orders yet"
          message="When you place an order, you can follow it here."
          action={<Link to="/" className={buttonClass('primary')}>Start shopping</Link>}
        />
      )
    }
    return (
      <div aria-busy={orders.isPlaceholderData} className={`flex flex-col gap-4 transition-opacity duration-150 ${orders.isPlaceholderData ? 'opacity-50' : ''}`}>
        {items.map((order) => <OrderCard key={order.id} order={order} />)}
        <Pagination page={page} pageSize={PAGE_SIZE} totalCount={totalCount} onChange={(p) => go(status, p)} />
      </div>
    )
  }

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <div>
          <h1 className="text-2xl font-bold">My orders</h1>
          <p className="text-ink-muted">Manage and track your orders</p>
        </div>
        <Link to="/" className="group inline-flex items-center gap-2 rounded-control text-sm font-medium text-primary hover:underline">
          Continue shopping
          <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-150 group-hover:translate-x-0.5 motion-reduce:transition-none" />
        </Link>
      </div>
      <OrderStatusTabs selected={status} />
      {list()}
    </section>
  )
}
