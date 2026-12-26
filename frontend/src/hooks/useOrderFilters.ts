import { useSearchParams } from 'react-router'
import { ORDER_STATUSES } from '../lib/orderStatus'
import type { OrderStatus } from '../types/orders'

export const orderFilterSearch = (status: OrderStatus | undefined, page = 1) => {
  const out = new URLSearchParams()
  if (status) out.set('status', status)
  if (page > 1) out.set('page', String(page))
  return out.toString()
}

// Page and status of the customer's order list. They live in the URL, so Back and a reload keep them.
export function useOrderFilters() {
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Math.floor(Number(params.get('page'))) || 1)
  const status = ORDER_STATUSES.find((s) => s === params.get('status'))
  const go = (nextStatus: OrderStatus | undefined, nextPage = 1) => setParams(orderFilterSearch(nextStatus, nextPage))
  return { page, status, go }
}
