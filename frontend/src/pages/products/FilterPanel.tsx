import { useState, type FormEvent } from 'react'
import { Button } from '../../components/Button'
import { CheckboxGroup } from '../../components/CheckboxGroup'
import { FormField } from '../../components/FormField'
import { formatStorage } from '../../lib/format'
import type { BrandDto, CategoryDto, ProductQuery } from '../../types/catalog'

const RAM_OPTIONS = [8, 16, 32, 64].map((gb) => ({ value: gb, label: `${gb} GB` }))
const STORAGE_OPTIONS = [256, 512, 1024, 2048].map((gb) => ({ value: gb, label: formatStorage(gb) }))

interface Props {
  query: ProductQuery
  brands: BrandDto[]
  categories: CategoryDto[]
  onChange: (changes: Partial<ProductQuery>) => void
  onClear: () => void
}

// Checkboxes apply at once; the text and price fields apply on "Apply" so typing does not fire a request per key.
export function FilterPanel({ query, brands, categories, onChange, onClear }: Props) {
  const [text, setText] = useState({
    q: query.q ?? '',
    cpu: query.cpu ?? '',
    minPrice: query.minPrice?.toString() ?? '',
    maxPrice: query.maxPrice?.toString() ?? '',
  })
  const set = (key: keyof typeof text) => (e: { target: { value: string } }) => setText({ ...text, [key]: e.target.value })
  const priceError =
    text.minPrice !== '' && text.maxPrice !== '' && Number(text.minPrice) > Number(text.maxPrice)
      ? 'Min price must not be above max price.'
      : undefined

  const apply = (e: FormEvent) => {
    e.preventDefault()
    if (priceError) return
    onChange({
      q: text.q.trim() || undefined,
      cpu: text.cpu.trim() || undefined,
      minPrice: text.minPrice === '' ? undefined : Number(text.minPrice),
      maxPrice: text.maxPrice === '' ? undefined : Number(text.maxPrice),
    })
  }

  return (
    <aside aria-label="Filters" className="flex flex-col gap-6 rounded-card bg-surface p-5 shadow-card">
      <form onSubmit={apply} className="flex flex-col gap-4">
        <FormField id="filter-q" label="Search" type="search" placeholder="Name or SKU" maxLength={100} value={text.q} onChange={set('q')} />
        <FormField id="filter-cpu" label="CPU" placeholder="e.g. i7, Ryzen 7" maxLength={100} value={text.cpu} onChange={set('cpu')} />
        <div className="grid grid-cols-2 gap-3">
          <FormField id="filter-min" label="Min price" type="number" min={0} inputMode="decimal" value={text.minPrice} onChange={set('minPrice')} />
          <FormField id="filter-max" label="Max price" type="number" min={0} inputMode="decimal" value={text.maxPrice} onChange={set('maxPrice')} error={priceError} />
        </div>
        <Button type="submit">Apply</Button>
      </form>
      {brands.length > 0 && (
        <CheckboxGroup
          legend="Brand"
          options={brands.map((b) => ({ value: b.id, label: b.name }))}
          selected={query.brandId ?? []}
          onChange={(brandId) => onChange({ brandId })}
        />
      )}
      {categories.length > 0 && (
        <CheckboxGroup
          legend="Category"
          options={categories.map((c) => ({ value: c.id, label: c.name }))}
          selected={query.categoryId ?? []}
          onChange={(categoryId) => onChange({ categoryId })}
        />
      )}
      <CheckboxGroup legend="RAM" options={RAM_OPTIONS} selected={query.ramGb ?? []} onChange={(ramGb) => onChange({ ramGb })} />
      <CheckboxGroup legend="Storage" options={STORAGE_OPTIONS} selected={query.storageGb ?? []} onChange={(storageGb) => onChange({ storageGb })} />
      <Button variant="ghost" onClick={onClear}>
        Clear all filters
      </Button>
    </aside>
  )
}
