import type { OrderStatus } from './orders'

// Mirrors the DTOs in docs/api/dashboard.md.
export interface StockItemDto {
  productId: number
  name: string
  sku: string
  thumbnailUrl: string | null
  stock: number
}

export interface AttentionDto {
  pendingOrders: number
  recheckRequests: number
  lowStock: number
  outOfStock: number
  lowestStock: StockItemDto[]
}

export interface DailySalesDto {
  date: string // a Vietnam day, yyyy-mm-dd
  revenue: number
  orderCount: number
}

export interface TopProductDto {
  productId: number
  name: string
  thumbnailUrl: string | null
  unitsSold: number
}

export interface SalesDto {
  from: string
  to: string
  revenue: number
  expectedRevenue: number
  ordersByStatus: Record<OrderStatus, number>
  daily: DailySalesDto[]
  topProducts: TopProductDto[]
}

export interface DashboardDto {
  attention: AttentionDto
  sales: SalesDto
}

export type DashboardDays = 7 | 30 | 90
