import { useListParams } from '../../../hooks/useListParams'
import { usePromotions } from '../../../hooks/usePromotions'
import type { PromotionStatus } from '../../../types/promotions'
import { PROMOTION_STATUS } from './promotionStatus'

const STATUSES = Object.keys(PROMOTION_STATUS) as PromotionStatus[]

// The admin code list. The API searches, filters and pages it.
export function useAdminPromotions() {
  const { get, set, searchWith, pageSize, requestedPage: page } = useListParams()
  const q = get('q').trim()
  const status = STATUSES.find((s) => s === get('status'))

  return {
    promotions: usePromotions({ page, pageSize, q: q || undefined, status }),
    q,
    set,
    tabs: [
      { label: 'All Codes', search: searchWith({ status: '' }), selected: !status },
      ...STATUSES.map((s) => ({ label: PROMOTION_STATUS[s].label, search: searchWith({ status: s }), selected: s === status })),
    ],
    isFiltered: !!(q || status || page > 1),
    clear: () => set({ q: '', status: '' }),
  }
}
