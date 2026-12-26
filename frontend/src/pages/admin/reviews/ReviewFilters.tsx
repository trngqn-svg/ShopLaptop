import { SearchField } from '../../../components/SearchField'
import { SelectField } from '../../../components/SelectField'

interface Props {
  filters: { q: string; rating: string; sort: string }
  onChange: (changes: Partial<Props['filters']>) => void
}

const RATING_OPTIONS = [{ value: '', label: 'All ratings' }, ...[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: n === 1 ? '1 star' : `${n} stars` }))]
const SORT_OPTIONS = [
  { value: '', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
]

export function ReviewFilters({ filters, onChange }: Props) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <SearchField id="review-q" label="Search product, customer, text" value={filters.q} onSearch={(q) => onChange({ q })} />
      <SelectField id="review-rating" label="Rating" options={RATING_OPTIONS} value={filters.rating} onChange={(e) => onChange({ rating: e.target.value })} />
      <SelectField id="review-sort" label="Sort by" options={SORT_OPTIONS} value={filters.sort} onChange={(e) => onChange({ sort: e.target.value })} className="xl:ml-auto" />
    </div>
  )
}
