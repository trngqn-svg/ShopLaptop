import { useListParams } from '../../../hooks/useListParams'
import { useEveryOrder } from '../../../hooks/useOrders'
import { NEXT_STATUSES, ORDER_STATUSES } from '../../../lib/orderStatus'
import type { OrderStatus, OrderSummaryDto } from '../../../types/orders'

const SORTS: Record<string, (a: OrderSummaryDto, b: OrderSummaryDto) => number> = {
  '': () => 0, // the API sends the newest first
  oldest: (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id,
  total_desc: (a, b) => b.total - a.total,
  total_asc: (a, b) => a.total - b.total,
}

// Start of a picked day (yyyy-mm-dd) in the admin's own time zone, or undefined when no valid day is picked.
const startOfDay = (day: string, plusDays = 0) => {
  const date = new Date(`${day}T00:00`)
  date.setDate(date.getDate() + plusDays)
  return Number.isNaN(date.getTime()) ? undefined : date
}

// The admin order list.
// The API filters by status only, so all orders are read once, then counted, searched and sorted here.
export function useAdminOrders() {
  const { get, set, searchWith, paginate } = useListParams()
  const orders = useEveryOrder()

  const all = orders.data ?? []
  const count = (status: OrderStatus) => all.filter((o) => o.status === status).length
  const status = ORDER_STATUSES.find((s) => s === get('status'))
  const q = get('q').trim().toLowerCase()
  const from = startOfDay(get('from'))
  const until = startOfDay(get('to'), 1) // the last day counts in full
  const sort = get('sort') in SORTS ? get('sort') : ''

  const matches = all
    .filter(
      (o) =>
        (!status || o.status === status) &&
        (!q || `#${o.id}`.includes(q) || o.customerEmail.toLowerCase().includes(q)) &&
        (!from || new Date(o.createdAt) >= from) &&
        (!until || new Date(o.createdAt) < until),
    )
    .toSorted(SORTS[sort])

  return {
    orders,
    counts: { total: all.length, pending: count('Pending'), processing: count('Confirmed') + count('Shipping'), delivered: count('Delivered') },
    tabs: [undefined, ...ORDER_STATUSES].map((s) => ({
      label: s ?? 'All Orders',
      search: searchWith({ status: s ?? '' }),
      selected: s === status,
      count: s && NEXT_STATUSES[s].length > 0 ? count(s) : undefined, // finished orders need nothing from the shop
    })),
    status,
    filters: { q: get('q'), from: get('from'), to: get('to'), sort },
    isFiltered: !!(q || from || until),
    clear: () => set({ q: '', from: '', to: '' }),
    set,
    ...paginate(matches),
  }
}
