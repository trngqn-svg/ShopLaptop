import { Link } from 'react-router'
import { ErrorState } from '../../../components/ErrorState'
import { OrderStatusBadge } from '../../../components/OrderStatusBadge'
import { PriceTag } from '../../../components/PriceTag'
import { SkeletonBar } from '../../../components/SkeletonBar'
import { useOrders } from '../../../hooks/useOrders'
import { formatDate } from '../../../lib/format'
import { errorMessage } from '../../../lib/problem'
import { SectionCard } from '../SectionCard'

// The latest orders, whatever period the page shows.
export function RecentOrders() {
  const orders = useOrders({ all: true, page: 1, pageSize: 5 })

  const list = () => {
    if (orders.isPending) return <div role="status" className="animate-pulse motion-reduce:animate-none"><span className="sr-only">Loading orders…</span><SkeletonBar className="h-48 w-full" /></div>
    if (!orders.data) return <ErrorState compact title="We couldn’t load the orders" message={errorMessage(orders.error)} onRetry={() => orders.refetch()} retrying={orders.isFetching} />
    if (orders.data.items.length === 0) return <p className="text-sm text-ink-muted">No orders yet.</p>
    return (
      <ul className="-my-3 divide-y divide-border text-sm">
        {orders.data.items.map((o) => (
          <li key={o.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
            <div className="min-w-0">
              <p className="flex items-center gap-2">
                <Link to={`/admin/orders/${o.id}`} className="rounded-control font-medium transition-colors duration-150 hover:text-primary">Order #{o.id}</Link>
                <OrderStatusBadge status={o.status} />
              </p>
              <p className="truncate text-xs text-ink-muted" title={o.customerEmail}>{o.customerEmail} · {formatDate(o.createdAt)}</p>
            </div>
            <PriceTag value={o.total} size="sm" />
          </li>
        ))}
      </ul>
    )
  }

  return (
    <SectionCard title="Recent Orders">
      {list()}
      <Link to="/admin/orders" className="w-fit rounded-control text-sm font-medium text-primary hover:underline">View all orders</Link>
    </SectionCard>
  )
}
