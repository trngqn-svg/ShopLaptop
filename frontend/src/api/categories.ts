import type { CategoryDto } from '../types/catalog'
import type { PagedResult } from '../types/common'
import { api } from './client'

// docs/api/categories.md. Filters need every category; 100 is the API's page-size cap.
export const getCategories = (signal?: AbortSignal) =>
  api<PagedResult<CategoryDto>>('/api/categories?pageSize=100', { signal })
