import { useSearchParams } from 'react-router'
import type { ProductQuery, ProductSort } from '../../types/catalog'

export const PAGE_SIZE = 12
const SORTS: ProductSort[] = ['newest', 'price_asc', 'price_desc', 'name_asc', 'discount_desc']

const numbers = (params: URLSearchParams, key: string) =>
  params.getAll(key).map(Number).filter((n) => Number.isInteger(n) && n > 0)

const number = (params: URLSearchParams, key: string) => {
  const raw = params.get(key)
  const n = raw === null || raw === '' ? NaN : Number(raw)
  return Number.isFinite(n) && n >= 0 ? n : undefined
}

// The filters live in the URL, so a filtered list can be bookmarked, shared and restored with Back.
export function useProductFilters() {
  const [params, setParams] = useSearchParams()

  const sort = params.get('sort') as ProductSort | null
  const query: ProductQuery = {
    page: number(params, 'page') || 1,
    pageSize: PAGE_SIZE,
    q: params.get('q') ?? undefined,
    cpu: params.get('cpu') ?? undefined,
    gpu: params.getAll('gpu').filter(Boolean),
    brandId: numbers(params, 'brandId'),
    categoryId: numbers(params, 'categoryId'),
    ramGb: numbers(params, 'ramGb'),
    storageGb: numbers(params, 'storageGb'),
    minPrice: number(params, 'minPrice'),
    maxPrice: number(params, 'maxPrice'),
    onSale: params.get('onSale') === 'true' || undefined,
    sort: sort && SORTS.includes(sort) ? sort : 'newest',
  }

  // Any filter change goes back to page 1; pass `page` alone to change pages.
  const update = (changes: Partial<ProductQuery>) => {
    const next = { ...query, page: 1, ...changes }
    const out = new URLSearchParams()
    for (const [key, value] of Object.entries(next)) {
      if (key === 'pageSize' || value === undefined || value === '') continue
      if (key === 'page' && value === 1) continue
      if (key === 'sort' && value === 'newest') continue
      if (Array.isArray(value)) value.forEach((v) => out.append(key, String(v)))
      else out.set(key, String(value))
    }
    setParams(out)
  }

  // Filters only: the search term, category and sort order stay.
  const clearFilters = () =>
    update({ cpu: undefined, minPrice: undefined, maxPrice: undefined, onSale: undefined, gpu: [], brandId: [], ramGb: [], storageGb: [] })

  // Everything, search included: back to the full list.
  const reset = () => setParams(new URLSearchParams())

  return { query, update, clearFilters, reset }
}
