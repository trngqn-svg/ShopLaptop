import type { CreateOrderRequest } from './orders'

// Mirrors the DTOs in docs/api/promotions.md.
export type PromotionType = 'Percent' | 'Amount'
export type PromotionStatus = 'Disabled' | 'Expired' | 'Scheduled' | 'UsedUp' | 'Active'

export interface UpdatePromotionRequest {
  type: PromotionType
  value: number // percent, or VND
  maxDiscount: number | null
  minSubtotal: number | null
  startsAt: string | null
  endsAt: string | null
  usageLimit: number | null
  isActive: boolean
}

export interface CreatePromotionRequest extends UpdatePromotionRequest {
  code: string
}

export interface PromotionDto extends CreatePromotionRequest {
  id: number
  usedCount: number // orders that are not cancelled
  status: PromotionStatus
  createdAt: string
}

export interface PromotionQuery {
  page?: number
  pageSize?: number
  q?: string
  status?: PromotionStatus
}

export interface PreviewPromotionRequest {
  code: string
  items: CreateOrderRequest['items']
}

export interface PromotionPreviewDto {
  code: string
  subtotal: number
  discount: number
  total: number
}
