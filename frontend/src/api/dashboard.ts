import type { PeriodDays } from '../types/common'
import type { DashboardDto } from '../types/dashboard'
import { api } from './client'

// docs/api/dashboard.md. Admin
export const getDashboard = (days: PeriodDays, signal?: AbortSignal) => api<DashboardDto>(`/api/dashboard?days=${days}`, { signal })
