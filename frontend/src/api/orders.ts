import type { CreateOrderRequest, OrderDto } from '../types/orders'
import { api } from './client'

// docs/api/orders.md
export const createOrder = (body: CreateOrderRequest) => api<OrderDto>('/api/orders', { method: 'POST', body })

export const getOrder = (id: number, signal?: AbortSignal) => api<OrderDto>(`/api/orders/${id}`, { signal })
