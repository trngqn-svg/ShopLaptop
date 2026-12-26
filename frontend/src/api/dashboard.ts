import type { DashboardDays, DashboardDto } from '../types/dashboard'
import { api } from './client'

// docs/api/dashboard.md. Admin
export const getDashboard = (days: DashboardDays, signal?: AbortSignal) => api<DashboardDto>(`/api/dashboard?days=${days}`, { signal })
