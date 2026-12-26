import type { OrderStatus } from '../types/orders'
import { StatusBadge, type StatusTone } from './StatusBadge'

const tones: Record<OrderStatus, StatusTone> = {
  Pending: 'warning',
  Confirmed: 'primary',
  Shipping: 'transit',
  Delivered: 'success',
  Cancelled: 'danger',
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <StatusBadge tone={tones[status]}>{status}</StatusBadge>
}
