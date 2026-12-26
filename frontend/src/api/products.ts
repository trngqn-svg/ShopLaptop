import type { ProductDto, ProductQuery, ProductRequest, ProductSaleDto, ProductSummaryDto } from '../types/catalog'
import type { PagedResult } from '../types/common'
import { api, toQueryString } from './client'

// docs/api/products.md
export const getProducts = (query: ProductQuery, signal?: AbortSignal) =>
  api<PagedResult<ProductSummaryDto>>(`/api/products${toQueryString({ ...query })}`, { signal })

export const getProduct = (id: number, signal?: AbortSignal) => api<ProductDto>(`/api/products/${id}`, { signal })

export const getProductBySlug = (slug: string, signal?: AbortSignal) =>
  api<ProductDto>(`/api/products/by-slug/${encodeURIComponent(slug)}`, { signal })

// Admin
// Every product, hidden ones included.
// shortcut: one request per 100 products; add status and stock filters to the API when the catalogue passes about 1,000.
export async function getAllProducts(signal?: AbortSignal) {
  const page = (n: number) => getProducts({ page: n, pageSize: 100, includeInactive: true, sort: 'name_asc' }, signal)
  const first = await page(1)
  const others = Array.from({ length: Math.ceil(first.totalCount / 100) - 1 }, (_, i) => page(i + 2))
  return [first, ...(await Promise.all(others))].flatMap((p) => p.items)
}

export const createProduct = (body: ProductRequest) => api<ProductDto>('/api/products', { method: 'POST', body })

export const updateProduct = (id: number, body: ProductRequest) =>
  api<ProductDto>(`/api/products/${id}`, { method: 'PUT', body })

export const updateProductStock = (id: number, stock: number) =>
  api<ProductDto>(`/api/products/${id}/stock`, { method: 'PUT', body: { stock } })

export const updateProductSale = (id: number, body: ProductSaleDto) =>
  api<ProductDto>(`/api/products/${id}/sale`, { method: 'PUT', body })

export const deleteProduct = (id: number) => api<void>(`/api/products/${id}`, { method: 'DELETE' })
