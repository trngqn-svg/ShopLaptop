import type { OrderStatus } from '../types/orders'

const styles: Record<OrderStatus, string> = {
  Pending: 'bg-warning-soft text-warning',
  Confirmed: 'bg-primary-soft text-primary',
  Shipping: 'bg-transit-soft text-transit',
  Delivered: 'bg-success-soft text-success',
  Cancelled: 'bg-danger-soft text-danger',
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}>{status}</span>
}
