import type { AiInsightsDto } from '../types/aiInsights'
import type { PeriodDays } from '../types/common'
import { api } from './client'

// docs/api/ai-insights.md. Admin
export const getAiInsights = (days: PeriodDays, signal?: AbortSignal) => api<AiInsightsDto>(`/api/ai-insights?days=${days}`, { signal })
