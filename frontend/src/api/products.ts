import type { ProductDto, ProductQuery, ProductRequest, ProductSaleDto, ProductSummaryDto } from '../types/catalog'
import type { PagedResult } from '../types/common'
import { getAllPages } from './allPages'
import { api, toQueryString } from './client'

// docs/api/products.md
export const getProducts = (query: ProductQuery, signal?: AbortSignal) =>
  api<PagedResult<ProductSummaryDto>>(`/api/products${toQueryString({ ...query })}`, { signal })

export const getProduct = (id: number, signal?: AbortSignal) => api<ProductDto>(`/api/products/${id}`, { signal })

export const getProductBySlug = (slug: string, signal?: AbortSignal) =>
  api<ProductDto>(`/api/products/by-slug/${encodeURIComponent(slug)}`, { signal })

// Admin
// Every product, hidden ones included.
export const getAllProducts = (signal?: AbortSignal) =>
  getAllPages((page) => getProducts({ page, pageSize: 100, includeInactive: true, sort: 'name_asc' }, signal))

export const createProduct = (body: ProductRequest) => api<ProductDto>('/api/products', { method: 'POST', body })

export const updateProduct = (id: number, body: ProductRequest) =>
  api<ProductDto>(`/api/products/${id}`, { method: 'PUT', body })

export const updateProductStock = (id: number, stock: number) =>
  api<ProductDto>(`/api/products/${id}/stock`, { method: 'PUT', body: { stock } })

export const updateProductSale = (id: number, body: ProductSaleDto) =>
  api<ProductDto>(`/api/products/${id}/sale`, { method: 'PUT', body })

export const deleteProduct = (id: number) => api<void>(`/api/products/${id}`, { method: 'DELETE' })
