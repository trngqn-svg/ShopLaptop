import type { StatusTone } from '../../../components/StatusBadge'
import type { PromotionStatus } from '../../../types/promotions'

export const PROMOTION_STATUS: Record<PromotionStatus, { label: string; tone: StatusTone }> = {
  Active: { label: 'Active', tone: 'success' },
  Scheduled: { label: 'Scheduled', tone: 'primary' },
  UsedUp: { label: 'Used Up', tone: 'warning' },
  Expired: { label: 'Expired', tone: 'neutral' },
  Disabled: { label: 'Off', tone: 'neutral' },
}
