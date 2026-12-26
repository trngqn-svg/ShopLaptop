import type { PeriodDays } from '../types/common'
import { useListParams } from './useListParams'

export const PERIODS: PeriodDays[] = [7, 30, 90]

// The period of an admin statistics page. It lives in the URL, so Back and a reload keep it.
export function usePeriod() {
  const { get, set } = useListParams()
  return {
    days: PERIODS.find((d) => String(d) === get('days')) ?? 30,
    setDays: (days: string) => set({ days }),
  }
}
