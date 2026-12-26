import { useSearchParams } from 'react-router'
import { useAllProducts } from '../../../hooks/useProducts'
import { isLowStock } from '../../../lib/stock'
import type { ProductSummaryDto } from '../../../types/catalog'

export const PAGE_SIZES = [10, 20, 50, 100]
const DEFAULT_PAGE_SIZE = 20

const TABS: { key: string; label: string; test: (p: ProductSummaryDto) => boolean }[] = [
  { key: 'all', label: 'All Products', test: () => true },
  { key: 'active', label: 'Active', test: (p) => p.isActive },
  { key: 'hidden', label: 'Hidden', test: (p) => !p.isActive },
  { key: 'low-stock', label: 'Low Stock', test: (p) => isLowStock(p.stock) },
  { key: 'out-of-stock', label: 'Out of Stock', test: (p) => p.stock === 0 },
]

type Filter = 'tab' | 'q' | 'brandId' | 'categoryId' | 'pageSize' | 'page'

// The admin product list. Its filters live in the URL, so Back, a reload and a stock change keep them.
// The API can neither filter by status or stock nor count them, so the whole catalogue is read once and filtered here.
export function useAdminProducts() {
  const [params, setParams] = useSearchParams()
  const products = useAllProducts()

  const get = (key: Filter) => params.get(key) ?? ''
  // Any change goes back to page 1; pass `page` alone to change pages. '' removes a filter.
  const searchWith = (changes: Partial<Record<Filter, string>>) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries({ page: '', ...changes })) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    return next.toString()
  }
  const set = (changes: Partial<Record<Filter, string>>) => setParams(searchWith(changes), { replace: 'q' in changes })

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

  const pageSize = PAGE_SIZES.find((n) => n === Number(get('pageSize'))) ?? DEFAULT_PAGE_SIZE
  // The last page can disappear, e.g. when its only product leaves the "Low Stock" tab.
  const page = Math.min(Math.max(1, Math.floor(Number(get('page'))) || 1), Math.max(1, Math.ceil(matches.length / pageSize)))

  return {
    products,
    counts: { total: all.length, active: count('active'), lowStock: count('low-stock'), outOfStock: count('out-of-stock') },
    tabs: TABS.map((t) => ({ label: t.label, search: searchWith({ tab: t.key === 'all' ? '' : t.key }), selected: t === tab })),
    filters: { q: get('q'), brandId: get('brandId'), categoryId: get('categoryId') },
    isFiltered: tab !== TABS[0] || !!(q || get('brandId') || get('categoryId')),
    clear: () => setParams({}),
    set,
    page,
    pageSize,
    totalCount: matches.length,
    rows: matches.slice((page - 1) * pageSize, page * pageSize),
  }
}
