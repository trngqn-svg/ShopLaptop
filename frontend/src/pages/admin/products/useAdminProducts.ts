import { useListParams } from '../../../hooks/useListParams'
import { useAllProducts } from '../../../hooks/useProducts'
import { isLowStock } from '../../../lib/stock'
import type { ProductSummaryDto } from '../../../types/catalog'

const TABS: { key: string; label: string; test: (p: ProductSummaryDto) => boolean }[] = [
  { key: 'all', label: 'All Products', test: () => true },
  { key: 'active', label: 'Active', test: (p) => p.isActive },
  { key: 'hidden', label: 'Hidden', test: (p) => !p.isActive },
  { key: 'low-stock', label: 'Low Stock', test: (p) => isLowStock(p.stock) },
  { key: 'out-of-stock', label: 'Out of Stock', test: (p) => p.stock === 0 },
]

// The admin product list.
// The API can neither filter by status or stock nor count them, so the whole catalogue is read once and filtered here.
export function useAdminProducts() {
  const { get, set, searchWith, paginate, clear } = useListParams()
  const products = useAllProducts()

  const all = products.data ?? []
  const count = (key: string) => all.filter(TABS.find((t) => t.key === key)!.test).length
  const tab = TABS.find((t) => t.key === get('tab')) ?? TABS[0]
  const q = get('q').trim().toLowerCase()
  const matches = all.filter(
    (p) =>
      tab.test(p) &&
      (!q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q)) &&
      (!get('brandId') || String(p.brand.id) === get('brandId')) &&
      (!get('categoryId') || String(p.category.id) === get('categoryId')),
  )

  return {
    products,
    counts: { total: all.length, active: count('active'), lowStock: count('low-stock'), outOfStock: count('out-of-stock') },
    tabs: TABS.map((t) => ({ label: t.label, search: searchWith({ tab: t.key === 'all' ? '' : t.key }), selected: t === tab })),
    filters: { q: get('q'), brandId: get('brandId'), categoryId: get('categoryId') },
    isFiltered: tab !== TABS[0] || !!(q || get('brandId') || get('categoryId')),
    clear,
    set,
    ...paginate(matches),
  }
}
