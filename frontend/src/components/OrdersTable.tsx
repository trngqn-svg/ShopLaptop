import { Link } from 'react-router'
import { formatDate } from '../lib/format'
import type { OrderSummaryDto } from '../types/orders'
import { OrderStatusBadge } from './OrderStatusBadge'
import { PriceTag } from './PriceTag'

interface Props {
  orders: OrderSummaryDto[]
  showCustomer?: boolean
}

// Used by "My orders" and by the admin order list (showCustomer).
export function OrdersTable({ orders, showCustomer = false }: Props) {
  return (
    <div className="overflow-x-auto rounded-card bg-surface shadow-card">
      <table className="w-full text-sm">
        <thead className="border-b border-border text-left text-ink-muted">
          <tr>
            <th className="px-4 py-3 font-medium">Order</th>
            {showCustomer && <th className="px-4 py-3 font-medium">Customer</th>}
            <th className="px-4 py-3 font-medium">Placed</th>
            <th className="px-4 py-3 font-medium">Items</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 text-right font-medium">Total</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => (
            <tr key={o.id} className="border-b border-border last:border-0">
              <td className="px-4 py-3">
                <Link to={`/orders/${o.id}`} className="font-medium text-primary hover:underline">#{o.id}</Link>
              </td>
              {showCustomer && <td className="px-4 py-3">{o.customerEmail}</td>}
              <td className="px-4 py-3 text-ink-muted">{formatDate(o.createdAt)}</td>
              <td className="px-4 py-3 tabular-nums">{o.itemCount}</td>
              <td className="px-4 py-3"><OrderStatusBadge status={o.status} /></td>
              <td className="px-4 py-3 text-right"><PriceTag value={o.total} size="sm" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
