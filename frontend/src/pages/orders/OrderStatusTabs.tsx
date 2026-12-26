import { FilterTabs } from '../../components/FilterTabs'
import { orderFilterSearch } from '../../hooks/useOrderFilters'
import { ORDER_STATUSES } from '../../lib/orderStatus'
import type { OrderStatus } from '../../types/orders'

export function OrderStatusTabs({ selected }: { selected: OrderStatus | undefined }) {
  const tabs = [undefined, ...ORDER_STATUSES].map((status) => ({
    label: status ?? 'All orders',
    search: orderFilterSearch(status),
    selected: status === selected,
  }))
  return <FilterTabs label="Order status" tabs={tabs} />
}
