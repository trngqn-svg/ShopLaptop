import { PackageX } from 'lucide-react'
import { useEffect } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { ApiError } from '../../../api/client'
import { buttonClass } from '../../../components/buttonClass'
import { EmptyState } from '../../../components/EmptyState'
import { ErrorState } from '../../../components/ErrorState'
import { OrderStatusBadge } from '../../../components/OrderStatusBadge'
import { useOrder } from '../../../hooks/useOrders'
import { formatDate } from '../../../lib/format'
import { errorMessage } from '../../../lib/problem'
import { OrderItemRow } from '../../orders/OrderItemRow'
import { Breadcrumb } from '../Breadcrumb'
import { DetailList } from '../DetailList'
import { SectionCard } from '../SectionCard'
import { AdminOrderSkeleton } from './AdminOrderSkeleton'
import { AdminOrderStatus } from './AdminOrderStatus'
import { AdminOrderSummary } from './AdminOrderSummary'
import { OrderActions } from './OrderActions'
import { adminOrderGrid } from './adminOrderLayout'

// /admin/orders/:id. Customers have their own page, OrderDetailPage.
export function AdminOrderDetailPage() {
  const id = Number(useParams().id)
  const order = useOrder(id)
  const listUrl = `/admin/orders${(useLocation().state as { listSearch?: string } | null)?.listSearch ?? ''}`

  // The list may have been scrolled down.
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [id])

  if (!Number.isInteger(id) || (order.error instanceof ApiError && order.error.status === 404))
    return <EmptyState neutral icon={PackageX} title="Order not found" message="There is no order with this number." action={<Link to={listUrl} className={buttonClass('secondary')}>Back to orders</Link>} />
  if (order.isPending) return <AdminOrderSkeleton />
  if (!order.data) return <ErrorState title="We couldn’t load this order" message={errorMessage(order.error)} onRetry={() => order.refetch()} retrying={order.isFetching} />

  const o = order.data
  return (
    <article className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Breadcrumb to={listUrl} parent="Orders" current={`Order #${o.id}`} />
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-semibold">Order #{o.id}</h1>
              <OrderStatusBadge status={o.status} />
            </div>
            <p className="text-sm text-ink-muted">Placed <time dateTime={o.createdAt}>{formatDate(o.createdAt)}</time></p>
          </div>
          <OrderActions key={o.id} order={o} />
        </div>
      </div>
      <div className={adminOrderGrid}>
        <div className="flex min-w-0 flex-col gap-6">
          <AdminOrderStatus status={o.status} />
          <SectionCard title="Order Items">
            <ul className="-my-4 divide-y divide-border">
              {o.items.map((item) => <OrderItemRow key={item.productId} item={item} admin />)}
            </ul>
            <p className="border-t border-border pt-4 text-xs text-ink-muted">Names and prices are from the time of the order. Pictures, SKUs and specs are the product’s current ones.</p>
          </SectionCard>
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <AdminOrderSummary order={o} />
          <SectionCard title="Customer Information">
            <DetailList rows={[['Email', o.customerEmail], ['Phone', o.shippingPhone]]} />
          </SectionCard>
          <SectionCard title="Shipping Address">
            <DetailList rows={[['Recipient', o.shippingName], ['Address', o.shippingAddress]]} />
          </SectionCard>
          <SectionCard title="Payment Information">
            {/* Every order is cash on delivery, and the API keeps no payment status (docs/api/orders.md). */}
            <DetailList rows={[['Method', 'Cash on delivery (COD)']]} />
          </SectionCard>
        </div>
      </div>
    </article>
  )
}
