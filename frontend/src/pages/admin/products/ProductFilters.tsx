import { SearchField } from '../../../components/SearchField'
import { SelectField } from '../../../components/SelectField'
import { useCatalogOptions } from '../../../hooks/useCatalogOptions'

interface Props {
  filters: { q: string; brandId: string; categoryId: string }
  onChange: (changes: Partial<Props['filters']>) => void
}

const options = (all: string, items: { id: number; name: string }[]) => [{ value: '', label: all }, ...items.map((i) => ({ value: String(i.id), label: i.name }))]

export function ProductFilters({ filters, onChange }: Props) {
  const { brands, categories } = useCatalogOptions()
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
      <SearchField id="admin-q" label="Search by name or SKU" value={filters.q} onSearch={(q) => onChange({ q })} />
      <SelectField id="filter-brand" label="Brand" options={options('All brands', brands)} value={filters.brandId} onChange={(e) => onChange({ brandId: e.target.value })} />
      <SelectField id="filter-category" label="Category" options={options('All categories', categories)} value={filters.categoryId} onChange={(e) => onChange({ categoryId: e.target.value })} />
    </div>
  )
}
