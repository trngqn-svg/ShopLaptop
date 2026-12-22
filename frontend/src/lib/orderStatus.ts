import type { OrderStatus } from '../types/orders'

export const ORDER_STATUSES: OrderStatus[] = ['Pending', 'Confirmed', 'Shipping', 'Delivered', 'Cancelled']

// Mirrors the transition table in docs/api/orders.md; the server still enforces it.
export const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  Pending: ['Confirmed', 'Cancelled'],
  Confirmed: ['Shipping', 'Cancelled'],
  Shipping: ['Delivered'],
  Delivered: [],
  Cancelled: [],
}
