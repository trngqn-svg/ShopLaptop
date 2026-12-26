import { useCustomers } from '../../../hooks/useCustomers'
import { useListParams } from '../../../hooks/useListParams'
import type { CustomerSort } from '../../../types/customers'

export const SORT_OPTIONS: { value: CustomerSort | ''; label: string }[] = [
  { value: '', label: 'Newest first' },
  { value: 'name_asc', label: 'Name: A to Z' },
  { value: 'orders_desc', label: 'Most orders' },
  { value: 'spent_desc', label: 'Highest spending' },
]

const TABS = [
  { label: 'All Customers', value: '' },
  { label: 'With Orders', value: 'true' },
  { label: 'No Orders', value: 'false' },
]

// The admin customer list. The API searches, filters, sorts and pages it.
export function useAdminCustomers() {
  const { get, set, searchWith, pageSize, requestedPage: page } = useListParams()
  const q = get('q').trim()
  const sort = SORT_OPTIONS.find((o) => o.value === get('sort'))?.value ?? ''
  const tab = TABS.find((t) => t.value === get('hasOrders')) ?? TABS[0]

  const customers = useCustomers({
    page,
    pageSize,
    q: q || undefined,
    hasOrders: tab.value ? tab.value === 'true' : undefined,
    sort: sort || undefined,
  })

  return {
    customers,
    page,
    pageSize,
    q,
    sort,
    set,
    tabs: TABS.map(({ label, value }) => ({ label, search: searchWith({ hasOrders: value }), selected: value === tab.value })),
    isFiltered: !!(q || tab.value || page > 1),
    clear: () => set({ q: '', hasOrders: '' }),
  }
}
