import type { ProductDto, ProductQuery, ProductSummaryDto } from '../types/catalog'
import type { PagedResult } from '../types/common'
import { api, toQueryString } from './client'

// docs/api/products.md (read operations; admin writes come with the admin pages).
export const getProducts = (query: ProductQuery, signal?: AbortSignal) =>
  api<PagedResult<ProductSummaryDto>>(`/api/products${toQueryString({ ...query })}`, { signal })

export const getProductBySlug = (slug: string, signal?: AbortSignal) =>
  api<ProductDto>(`/api/products/by-slug/${encodeURIComponent(slug)}`, { signal })
