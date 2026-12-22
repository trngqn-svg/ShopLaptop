import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getOrder, getOrders } from '../api/orders'
import type { OrderQuery } from '../types/orders'

export function useOrders(query: OrderQuery) {
  return useQuery({
    queryKey: ['orders', 'list', query],
    queryFn: ({ signal }) => getOrders(query, signal),
    placeholderData: keepPreviousData,
  })
}

export function useOrder(id: number) {
  return useQuery({ queryKey: ['orders', id], queryFn: ({ signal }) => getOrder(id, signal), enabled: Number.isInteger(id) })
}
