import { Link } from 'react-router'
import { ErrorState } from '../../../components/ErrorState'
import { SkeletonBar } from '../../../components/SkeletonBar'
import { useOrders } from '../../../hooks/useOrders'
import { errorMessage } from '../../../lib/problem'
import { OrderRows } from '../orders/OrderRows'
import { SectionCard } from '../SectionCard'

// The latest orders, whatever period the page shows.
export function RecentOrders() {
  const orders = useOrders({ all: true, page: 1, pageSize: 5 })

  const list = () => {
    if (orders.isPending) return <div role="status" className="animate-pulse motion-reduce:animate-none"><span className="sr-only">Loading orders…</span><SkeletonBar className="h-48 w-full" /></div>
    if (!orders.data) return <ErrorState compact title="We couldn’t load the orders" message={errorMessage(orders.error)} onRetry={() => orders.refetch()} retrying={orders.isFetching} />
    if (orders.data.items.length === 0) return <p className="text-sm text-ink-muted">No orders yet.</p>
    return <OrderRows orders={orders.data.items} showCustomer />
  }

  return (
    <SectionCard title="Recent Orders">
      {list()}
      <Link to="/admin/orders" className="w-fit rounded-control text-sm font-medium text-primary hover:underline">View all orders</Link>
    </SectionCard>
  )
}
