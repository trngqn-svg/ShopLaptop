import type { BrandDto } from '../types/catalog'
import type { PagedResult } from '../types/common'
import { api } from './client'

// docs/api/brands.md. Lists ask for 100, the API's page-size cap: the shop has far fewer brands.
export const getBrands = (signal?: AbortSignal) => api<PagedResult<BrandDto>>('/api/brands?pageSize=100', { signal })

export const createBrand = (name: string) => api<BrandDto>('/api/brands', { method: 'POST', body: { name } })

export const updateBrand = (id: number, name: string) => api<BrandDto>(`/api/brands/${id}`, { method: 'PUT', body: { name } })

export const deleteBrand = (id: number) => api<void>(`/api/brands/${id}`, { method: 'DELETE' })
