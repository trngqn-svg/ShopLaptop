import { useQuery } from '@tanstack/react-query'
import { getOrder } from '../api/orders'

export function useOrder(id: number) {
  return useQuery({ queryKey: ['orders', id], queryFn: ({ signal }) => getOrder(id, signal), enabled: Number.isInteger(id) })
}
