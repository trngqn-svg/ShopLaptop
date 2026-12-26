import type { OrderStatus } from './orders'

// Mirrors the DTOs in docs/api/customers.md.
export interface CustomerSummaryDto {
  id: string
  fullName: string
  email: string
  phoneNumber: string | null
  createdAt: string | null // null for accounts older than this field
  orderCount: number // cancelled orders left out
  totalSpent: number // delivered orders only
  lastOrderAt: string | null
}

export interface CustomerDto extends CustomerSummaryDto {
  avatar: string | null
  ordersByStatus: Record<OrderStatus, number>
}

export type CustomerSort = 'newest' | 'name_asc' | 'orders_desc' | 'spent_desc'

export interface CustomerQuery {
  page: number
  pageSize: number
  q?: string
  hasOrders?: boolean
  sort?: CustomerSort
}
