// Mirrors the DTOs in docs/api/orders.md.
export type OrderStatus = 'Pending' | 'Confirmed' | 'Shipping' | 'Delivered' | 'Cancelled'

export interface OrderItemDto {
  productId: number
  productName: string
  unitPrice: number
  quantity: number
  lineTotal: number
}

export interface OrderDto {
  id: number
  userId: string
  customerEmail: string
  status: OrderStatus
  shippingName: string
  shippingPhone: string
  shippingAddress: string
  total: number
  createdAt: string
  items: OrderItemDto[]
}

export interface OrderSummaryDto {
  id: number
  userId: string
  customerEmail: string
  status: OrderStatus
  total: number
  itemCount: number
  createdAt: string
}

// Prices are never sent: the server reads them (business rule 1). expectedTotal is what the customer saw;
// the server refuses the order if its own total differs.
export interface CreateOrderRequest {
  shippingName: string
  shippingPhone: string
  shippingAddress: string
  expectedTotal: number
  items: { productId: number; quantity: number }[]
}

export interface OrderQuery {
  page?: number
  pageSize?: number
  status?: OrderStatus
  all?: boolean
  userId?: string // Admin, with all
}
