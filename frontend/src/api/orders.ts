import type { PagedResult } from '../types/common'
import type { CreateOrderRequest, OrderDto, OrderQuery, OrderStatus, OrderSummaryDto } from '../types/orders'
import { getAllPages } from './allPages'
import { api, toQueryString } from './client'

// docs/api/orders.md
export const createOrder = (body: CreateOrderRequest) => api<OrderDto>('/api/orders', { method: 'POST', body })

export const getOrders = (query: OrderQuery, signal?: AbortSignal) =>
  api<PagedResult<OrderSummaryDto>>(`/api/orders${toQueryString({ ...query })}`, { signal })

export const getOrder = (id: number, signal?: AbortSignal) => api<OrderDto>(`/api/orders/${id}`, { signal })

export const cancelOrder = (id: number) => api<OrderDto>(`/api/orders/${id}/cancel`, { method: 'POST' })

// Admin
export const getEveryOrder = (signal?: AbortSignal) => getAllPages((page) => getOrders({ page, pageSize: 100, all: true }, signal))

export const updateOrderStatus = (id: number, status: OrderStatus) =>
  api<OrderDto>(`/api/orders/${id}/status`, { method: 'PUT', body: { status } })
