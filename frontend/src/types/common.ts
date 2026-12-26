// Mirrors ShopLaptop.Core.Common (docs/api/README.md conventions).
export interface PagedResult<T> {
  items: T[]
  page: number
  pageSize: number
  totalCount: number
}

// The periods of the admin statistics (docs/api/dashboard.md, ai-insights.md).
export type PeriodDays = 7 | 30 | 90

// RFC 7807 body returned for every error by the API.
export interface ProblemDetails {
  type?: string
  title?: string
  status?: number
  detail?: string
  errors?: Record<string, string[]>
  productIds?: number[]
  total?: number
  reasonCode?: string
  minSubtotal?: number
}
