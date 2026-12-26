// Mirrors the DTOs in docs/api/orders.md.
export type OrderStatus = 'Pending' | 'Confirmed' | 'Shipping' | 'Delivered' | 'Cancelled'

export interface OrderItemDto {
  productId: number
  productName: string
  unitPrice: number
  quantity: number
  lineTotal: number
}

export interface OrderStatusChangeDto {
  status: OrderStatus
  changedAt: string
  byCustomer: boolean
  changedBy: string | null // the person's name, for Admins only
}

export interface OrderDto {
  id: number
  userId: string
  customerEmail: string
  status: OrderStatus
  shippingName: string
  shippingPhone: string
  shippingAddress: string
  subtotal: number
  promotionCode: string | null
  discount: number
  total: number // subtotal − discount
  createdAt: string
  items: OrderItemDto[]
  statusHistory: OrderStatusChangeDto[] // oldest first; old orders lack some steps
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
  promotionCode: string | null
  expectedTotal: number // after the discount
  items: { productId: number; quantity: number }[]
}

export interface OrderQuery {
  page?: number
  pageSize?: number
  status?: OrderStatus
  all?: boolean
  userId?: string // Admin, with all
}
