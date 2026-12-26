import { useListParams } from '../../../hooks/useListParams'
import { useAllReviews } from '../../../hooks/useReviews'
import { reviewDate } from '../../../lib/reviewDate'
import type { ModeratedReviewDto } from '../../../types/reviews'

const TABS: { key: string; label: string; empty: string; test: (r: ModeratedReviewDto) => boolean }[] = [
  { key: '', label: 'All Reviews', empty: 'No reviews yet.', test: () => true },
  { key: 'recheck', label: 'Recheck Requests', empty: 'No pending recheck requests.', test: (r) => r.recheckRequestedAt !== null },
  { key: 'hidden', label: 'Hidden', empty: 'No hidden reviews.', test: (r) => r.isHidden },
  { key: 'public', label: 'Public', empty: 'No public reviews.', test: (r) => !r.isHidden },
]

// The admin review list.
// The API can neither search nor filter by rating, so all reviews are read once and filtered here.
export function useAdminReviews() {
  const { get, set, searchWith, paginate } = useListParams()
  const reviews = useAllReviews()

  const all = reviews.data ?? []
  const tab = TABS.find((t) => t.key === get('show')) ?? TABS[0]
  const q = get('q').trim().toLowerCase()
  const rating = ['1', '2', '3', '4', '5'].includes(get('rating')) ? get('rating') : ''
  const sort = get('sort') === 'oldest' ? 'oldest' : ''

  const matches = all
    .filter(
      (r) =>
        tab.test(r) &&
        (!q || [r.productName, r.authorName, r.comment ?? ''].some((text) => text.toLowerCase().includes(q))) &&
        (!rating || r.rating === Number(rating)),
    )
    .toSorted((a, b) => (reviewDate(a).localeCompare(reviewDate(b)) || a.id - b.id) * (sort ? 1 : -1))

  return {
    reviews,
    all,
    tabs: TABS.map((t) => ({
      label: t.label,
      search: searchWith({ show: t.key }),
      selected: t === tab,
      count: t.key === 'recheck' ? all.filter(t.test).length : undefined,
    })),
    emptyTitle: tab.empty,
    filters: { q: get('q'), rating, sort },
    isFiltered: !!(q || rating),
    clear: () => set({ q: '', rating: '' }),
    set,
    ...paginate(matches),
  }
}
