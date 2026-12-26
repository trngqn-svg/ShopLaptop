import { fromDateInput, toDateInput } from '../../../lib/dateInput'
import type { CreatePromotionRequest, PromotionDto } from '../../../types/promotions'

const text = (value: number | null | undefined) => (value == null ? '' : String(value))
const number = (value: string) => (value === '' ? null : Number(value))

export const toFormValues = (p?: PromotionDto) => ({
  code: p?.code ?? '',
  type: p?.type ?? 'Percent',
  value: text(p?.value),
  maxDiscount: text(p?.maxDiscount),
  minSubtotal: text(p?.minSubtotal),
  startsAt: toDateInput(p?.startsAt ?? null),
  endsAt: toDateInput(p?.endsAt ?? null),
  usageLimit: text(p?.usageLimit),
  isActive: String(p?.isActive ?? true),
})

export type PromotionFormValues = ReturnType<typeof toFormValues>

export const toRequest = (v: PromotionFormValues): CreatePromotionRequest => ({
  code: v.code,
  type: v.type === 'Amount' ? 'Amount' : 'Percent',
  value: Number(v.value),
  maxDiscount: v.type === 'Amount' ? null : number(v.maxDiscount), // the field is hidden for an amount
  minSubtotal: number(v.minSubtotal),
  startsAt: fromDateInput(v.startsAt),
  endsAt: fromDateInput(v.endsAt),
  usageLimit: number(v.usageLimit),
  isActive: v.isActive === 'true',
})
