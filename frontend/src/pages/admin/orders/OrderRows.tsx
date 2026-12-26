import { Link } from 'react-router'
import { OrderStatusBadge } from '../../../components/OrderStatusBadge'
import { PriceTag } from '../../../components/PriceTag'
import { formatDate } from '../../../lib/format'
import type { OrderSummaryDto } from '../../../types/orders'

interface Props {
  orders: OrderSummaryDto[]
  showCustomer?: boolean
}

// A short list of orders inside a card. The full table is OrdersTable.
export function OrderRows({ orders, showCustomer = false }: Props) {
  return (
    <ul className="-my-3 divide-y divide-border text-sm">
      {orders.map((o) => (
        <li key={o.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3">
          <div className="min-w-0">
            <p className="flex items-center gap-2">
              <Link to={`/admin/orders/${o.id}`} className="rounded-control font-medium transition-colors duration-150 hover:text-primary">Order #{o.id}</Link>
              <OrderStatusBadge status={o.status} />
            </p>
            <p className="truncate text-xs text-ink-muted" title={showCustomer ? o.customerEmail : undefined}>{showCustomer && `${o.customerEmail} · `}{formatDate(o.createdAt)}</p>
          </div>
          <PriceTag value={o.total} size="sm" />
        </li>
      ))}
    </ul>
  )
}
