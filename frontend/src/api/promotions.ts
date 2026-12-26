import type { PagedResult } from '../types/common'
import type { CreatePromotionRequest, PreviewPromotionRequest, PromotionDto, PromotionPreviewDto, PromotionQuery, UpdatePromotionRequest } from '../types/promotions'
import { api, toQueryString } from './client'

// docs/api/promotions.md
export const previewPromotion = (body: PreviewPromotionRequest, signal?: AbortSignal) =>
  api<PromotionPreviewDto>('/api/promotions/preview', { method: 'POST', body, signal })

// Admin
export const getPromotions = (query: PromotionQuery, signal?: AbortSignal) =>
  api<PagedResult<PromotionDto>>(`/api/promotions${toQueryString({ ...query })}`, { signal })

export const createPromotion = (body: CreatePromotionRequest) => api<PromotionDto>('/api/promotions', { method: 'POST', body })

export const updatePromotion = (id: number, body: UpdatePromotionRequest) => api<PromotionDto>(`/api/promotions/${id}`, { method: 'PUT', body })

export const deletePromotion = (id: number) => api<void>(`/api/promotions/${id}`, { method: 'DELETE' })
