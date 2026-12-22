import type { CategoryDto } from '../types/catalog'
import type { PagedResult } from '../types/common'
import { api } from './client'

// docs/api/categories.md. Lists ask for 100, the API's page-size cap: the shop has far fewer categories.
export const getCategories = (signal?: AbortSignal) =>
  api<PagedResult<CategoryDto>>('/api/categories?pageSize=100', { signal })

export const createCategory = (name: string) => api<CategoryDto>('/api/categories', { method: 'POST', body: { name } })

export const updateCategory = (id: number, name: string) =>
  api<CategoryDto>(`/api/categories/${id}`, { method: 'PUT', body: { name } })

export const deleteCategory = (id: number) => api<void>(`/api/categories/${id}`, { method: 'DELETE' })
