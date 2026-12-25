import type { ProductSummaryDto } from '../types/catalog'
import type { PagedResult } from '../types/common'
import { api } from './client'

// docs/api/favorites.md. 100 is both the largest page and the most favorites a user can add.
export const getFavorites = (signal?: AbortSignal) =>
  api<PagedResult<ProductSummaryDto>>('/api/favorites?pageSize=100', { signal })

export const addFavorite = (productId: number) => api<void>(`/api/favorites/${productId}`, { method: 'PUT' })

export const removeFavorite = (productId: number) => api<void>(`/api/favorites/${productId}`, { method: 'DELETE' })
