import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getEveryOrder, getOrder, getOrders } from '../api/orders'
import type { OrderQuery } from '../types/orders'

export function useOrders(query: OrderQuery) {
  return useQuery({
    queryKey: ['orders', 'list', query],
    queryFn: ({ signal }) => getOrders(query, signal),
    placeholderData: keepPreviousData,
  })
}

// Admin: every customer's orders.
export function useEveryOrder() {
  return useQuery({ queryKey: ['orders', 'list', 'admin'], queryFn: ({ signal }) => getEveryOrder(signal) })
}

export function useOrder(id: number) {
  return useQuery({ queryKey: ['orders', id], queryFn: ({ signal }) => getOrder(id, signal), enabled: Number.isInteger(id) })
}
