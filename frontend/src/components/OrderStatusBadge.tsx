import type { OrderStatus } from '../types/orders'

const styles: Record<OrderStatus, string> = {
  Pending: 'bg-primary-soft text-primary',
  Confirmed: 'bg-primary-soft text-primary',
  Shipping: 'bg-primary-soft text-primary',
  Delivered: 'bg-canvas text-success',
  Cancelled: 'bg-danger-soft text-danger',
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}>{status}</span>
}
