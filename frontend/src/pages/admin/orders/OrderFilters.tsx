import { fieldClass } from '../../../components/fieldClass'
import { SearchField } from '../../../components/SearchField'
import { SelectField } from '../../../components/SelectField'

interface Props {
  filters: { q: string; from: string; to: string; sort: string }
  onChange: (changes: Partial<Props['filters']>) => void
}

const SORT_OPTIONS = [
  { value: '', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'total_desc', label: 'Total: high to low' },
  { value: 'total_asc', label: 'Total: low to high' },
]

export function OrderFilters({ filters, onChange }: Props) {
  const { q, from, to, sort } = filters
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <SearchField id="order-q" label="Search by order ID or email" value={q} onSearch={(text) => onChange({ q: text })} />
      <div role="group" aria-label="Order date" className="flex flex-wrap items-center gap-x-4 gap-y-3 text-sm text-ink-muted">
        <label className="flex items-center gap-2">
          From <input type="date" max={to || undefined} value={from} onChange={(e) => onChange({ from: e.target.value })} className={`${fieldClass} text-ink`} />
        </label>
        <label className="flex items-center gap-2">
          To <input type="date" min={from || undefined} value={to} onChange={(e) => onChange({ to: e.target.value })} className={`${fieldClass} text-ink`} />
        </label>
      </div>
      <SelectField id="order-sort" label="Sort by" options={SORT_OPTIONS} value={sort} onChange={(e) => onChange({ sort: e.target.value })} className="xl:ml-auto" />
    </div>
  )
}
