import type { BrandDto } from '../types/catalog'
import type { PagedResult } from '../types/common'
import { api } from './client'

// docs/api/brands.md. Filters need every brand; 100 is the API's page-size cap.
export const getBrands = (signal?: AbortSignal) => api<PagedResult<BrandDto>>('/api/brands?pageSize=100', { signal })
