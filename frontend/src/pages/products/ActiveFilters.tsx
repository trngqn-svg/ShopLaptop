import { X } from 'lucide-react'
import { formatPrice, formatStorage } from '../../lib/format'
import type { BrandDto, ProductQuery } from '../../types/catalog'

interface Props {
  query: ProductQuery
  brands: BrandDto[]
  onChange: (changes: Partial<ProductQuery>) => void
  className?: string
}

type ListKey = 'brandId' | 'ramGb' | 'storageGb'

// One removable chip per applied filter. Search (header) and category (tabs) are not filters.
export function ActiveFilters({ query, brands, onChange, className = '' }: Props) {
  const listChips = (key: ListKey, name: string, labelOf: (value: number) => string | undefined) =>
    (query[key] ?? []).map((value) => ({
      id: `${key}-${value}`,
      name,
      label: labelOf(value),
      remove: { [key]: query[key]?.filter((v) => v !== value) } as Partial<ProductQuery>,
    }))

  const chips = [
    { id: 'sale', name: 'Deals', label: query.onSale && 'On sale', remove: { onSale: undefined } },
    { id: 'cpu', name: 'CPU', label: query.cpu, remove: { cpu: undefined } },
    { id: 'min', name: 'Min price', label: query.minPrice !== undefined && `From ${formatPrice(query.minPrice)}`, remove: { minPrice: undefined } },
    { id: 'max', name: 'Max price', label: query.maxPrice !== undefined && `Up to ${formatPrice(query.maxPrice)}`, remove: { maxPrice: undefined } },
    ...listChips('brandId', 'Brand', (id) => brands.find((b) => b.id === id)?.name),
    ...(query.gpu ?? []).map((gpu) => ({ id: `gpu-${gpu}`, name: 'GPU', label: gpu, remove: { gpu: query.gpu?.filter((v) => v !== gpu) } })),
    ...listChips('ramGb', 'RAM', (gb) => `${gb} GB`),
    ...listChips('storageGb', 'Storage', formatStorage),
  ].filter((chip) => chip.label)

  if (chips.length === 0) return null
  return (
    <ul aria-label="Applied filters" className={`flex flex-wrap gap-2 ${className}`}>
      {chips.map((chip) => (
        <li key={chip.id} className="max-w-full">
          <button
            type="button"
            onClick={() => onChange(chip.remove)}
            aria-label={`Remove filter ${chip.name}: ${chip.label}`}
            className="inline-flex max-w-full cursor-pointer items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1.5 text-sm text-primary hover:text-primary-hover"
          >
            <span className="truncate">{chip.label}</span>
            <X aria-hidden="true" className="size-4 shrink-0" />
          </button>
        </li>
      ))}
    </ul>
  )
}
