import { useRef, useState } from 'react'
import { Button } from '../../components/Button'
import { CheckboxGroup } from '../../components/CheckboxGroup'
import { formatStorage } from '../../lib/format'
import type { BrandDto, ProductQuery } from '../../types/catalog'
import { ActiveFilters } from './ActiveFilters'
import { FilterHeader } from './FilterHeader'
import { FilterSection } from './FilterSection'
import { TextFilters } from './TextFilters'

// Matched as a substring of the product's GPU, so "RTX 4060" finds "NVIDIA RTX 4060". Add new models here.
const GPU_OPTIONS = ['RTX 3050', 'RTX 4050', 'RTX 4060', 'RTX 4070', 'RTX 4080'].map((gpu) => ({ value: gpu, label: gpu }))
const RAM_OPTIONS = [8, 16, 32, 64].map((gb) => ({ value: gb, label: `${gb} GB` }))
const STORAGE_OPTIONS = [256, 512, 1024, 2048].map((gb) => ({ value: gb, label: formatStorage(gb) }))
const SALE_OPTIONS = [{ value: 'sale', label: 'On sale' }]
const BODY_ID = 'filter-body'

interface Props {
  query: ProductQuery
  brands: BrandDto[]
  onChange: (changes: Partial<ProductQuery>) => void
  onClear: () => void
  resultCount: number | undefined
}

// Search lives in the header and category in the tabs above the list. Checkboxes apply at once.
export function FilterPanel({ query, brands, onChange, onClear, resultCount }: Props) {
  const [open, setOpen] = useState(false) // used below lg only; wide screens always show the filters
  const panel = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const { brandId = [], gpu = [], ramGb = [], storageGb = [] } = query
  const hasFilters =
    !!query.cpu || !!query.onSale || query.minPrice !== undefined || query.maxPrice !== undefined || brandId.length + gpu.length + ramGb.length + storageGb.length > 0

  // Go back to the top of the panel, so folding it brings the first results into view.
  const showResults = () => {
    panel.current?.scrollIntoView()
    toggle.current?.focus({ preventScroll: true })
    setOpen(false)
  }

  return (
    // On wide screens the panel follows the page below the sticky header; if taller than the window, the part under its title scrolls.
    <aside
      ref={panel}
      aria-label="Filters"
      className="flex flex-col rounded-card bg-surface shadow-card lg:sticky lg:top-24 lg:max-h-[calc(100dvh-(--spacing(28)))] lg:self-start lg:overflow-hidden"
    >
      <FilterHeader hasFilters={hasFilters} onClear={onClear} open={open} onToggle={() => setOpen(!open)} bodyId={BODY_ID} toggleRef={toggle} />
      {/* The gutter is reserved so folding a section does not shift the content sideways */}
      <div className="min-h-0 px-5 lg:overflow-y-auto lg:pr-3 lg:[scrollbar-color:color-mix(in_srgb,var(--color-ink-muted)_40%,transparent)_transparent] lg:[scrollbar-gutter:stable] lg:[scrollbar-width:thin]">
        <ActiveFilters query={query} brands={brands} onChange={onChange} className={open ? 'pt-5' : 'max-lg:pb-5 lg:pt-5'} />
        <div id={BODY_ID} className={`flex flex-col gap-4 divide-y divide-border py-5 *:not-last:pb-4 ${open ? '' : 'max-lg:hidden'}`}>
          <FilterSection title="Deals">
            <CheckboxGroup hideLegend legend="Deals" options={SALE_OPTIONS} selected={query.onSale ? ['sale'] : []} onChange={(on) => onChange({ onSale: on.length > 0 || undefined })} />
          </FilterSection>
          <FilterSection title="CPU & price">
            {/* key: remount when these filters change in the URL (Back, Clear all) so the inputs show them */}
            <TextFilters key={[query.cpu, query.minPrice, query.maxPrice].join('|')} query={query} onChange={onChange} />
          </FilterSection>
          {brands.length > 0 && (
            <FilterSection title="Brand">
              <CheckboxGroup hideLegend legend="Brand" options={brands.map((b) => ({ value: b.id, label: b.name }))} selected={brandId} onChange={(ids) => onChange({ brandId: ids })} />
            </FilterSection>
          )}
          <FilterSection title="GPU">
            <CheckboxGroup hideLegend legend="GPU" options={GPU_OPTIONS} selected={gpu} onChange={(gpus) => onChange({ gpu: gpus })} />
          </FilterSection>
          <FilterSection title="RAM">
            <CheckboxGroup hideLegend legend="RAM" options={RAM_OPTIONS} selected={ramGb} onChange={(gb) => onChange({ ramGb: gb })} />
          </FilterSection>
          <FilterSection title="Storage">
            <CheckboxGroup hideLegend legend="Storage" options={STORAGE_OPTIONS} selected={storageGb} onChange={(gb) => onChange({ storageGb: gb })} />
          </FilterSection>
        </div>
      </div>
      {open && (
        <Button className="sticky bottom-4 mx-5 mb-5 shadow-card-hover lg:hidden" onClick={showResults}>
          {resultCount === undefined ? 'Show products' : `Show ${resultCount} products`}
        </Button>
      )}
    </aside>
  )
}
