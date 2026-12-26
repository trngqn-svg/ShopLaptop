import type { PagedResult } from '../types/common'
import type { CustomerDto, CustomerQuery, CustomerSummaryDto } from '../types/customers'
import { api, toQueryString } from './client'

// docs/api/customers.md. Admin
export const getCustomers = (query: CustomerQuery, signal?: AbortSignal) =>
  api<PagedResult<CustomerSummaryDto>>(`/api/customers${toQueryString({ ...query })}`, { signal })

export const getCustomer = (id: string, signal?: AbortSignal) => api<CustomerDto>(`/api/customers/${encodeURIComponent(id)}`, { signal })
