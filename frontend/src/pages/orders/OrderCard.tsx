import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { buttonClass } from '../../components/buttonClass'
import { OrderStatusBadge } from '../../components/OrderStatusBadge'
import { PriceTag } from '../../components/PriceTag'
import { useOrder } from '../../hooks/useOrders'
import { formatDate } from '../../lib/format'
import type { OrderSummaryDto } from '../../types/orders'
import { OrderItemRow } from './OrderItemRow'
import { OrderItemsSkeleton } from './OrderItemsSkeleton'
import { FROM_ORDER_LIST } from './orderNavigation'

const MAX_ITEMS = 2

// The list endpoint has no products, so each card reads its own order. The order page then opens from the same cache.
export function OrderCard({ order }: { order: OrderSummaryDto }) {
  const details = useOrder(order.id)
  const items = details.data?.items
  const hidden = (items?.length ?? 0) - MAX_ITEMS
  const url = `/orders/${order.id}`

  return (
    <article aria-labelledby={`order-${order.id}`} className="rounded-card bg-surface shadow-card transition duration-200 starting:opacity-0 hover:shadow-card-hover motion-reduce:transition-none">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border px-4 py-4 sm:px-6">
        <div>
          <h2 id={`order-${order.id}`} className="font-semibold">
            <Link to={url} state={FROM_ORDER_LIST} className="rounded-control transition-colors duration-150 hover:text-primary">Order #{order.id}</Link>
          </h2>
          <p className="text-sm text-ink-muted">Placed <time dateTime={order.createdAt}>{formatDate(order.createdAt)}</time></p>
        </div>
        <OrderStatusBadge status={order.status} />
      </header>
      <div className="px-4 sm:px-6">
        {items ? (
          <ul className="divide-y divide-border">{items.slice(0, MAX_ITEMS).map((item) => <OrderItemRow key={item.productId} item={item} />)}</ul>
        ) : details.isError ? (
          <p className="py-4 text-sm text-ink-muted">
            {order.itemCount} {order.itemCount === 1 ? 'item' : 'items'}. We couldn’t load the products.{' '}
            <button type="button" onClick={() => details.refetch()} className="cursor-pointer rounded-control font-medium text-primary hover:underline">Try again</button>
          </p>
        ) : (
          <OrderItemsSkeleton rows={Math.min(order.itemCount, MAX_ITEMS)} />
        )}
        {hidden > 0 && <p className="border-t border-border py-3 text-sm text-ink-muted">+ {hidden} more {hidden === 1 ? 'item' : 'items'}</p>}
      </div>
      <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-4 py-4 sm:px-6">
        <p className="flex items-baseline gap-2 text-sm text-ink-muted">Total <PriceTag value={order.total} /></p>
        <Link to={url} state={FROM_ORDER_LIST} className={`${buttonClass('outline')} max-sm:w-full`}>
          View order details
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      </footer>
    </article>
  )
}
