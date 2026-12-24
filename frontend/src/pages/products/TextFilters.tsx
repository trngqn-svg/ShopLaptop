import { useState, type FormEvent } from 'react'
import { Button } from '../../components/Button'
import { FormField } from '../../components/FormField'
import type { ProductQuery } from '../../types/catalog'

interface Props {
  query: ProductQuery
  onChange: (changes: Partial<ProductQuery>) => void
}

// CPU and price. They apply on "Apply" so typing does not fire a request per key.
export function TextFilters({ query, onChange }: Props) {
  const [text, setText] = useState({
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
      cpu: text.cpu.trim() || undefined,
      minPrice: text.minPrice === '' ? undefined : Number(text.minPrice),
      maxPrice: text.maxPrice === '' ? undefined : Number(text.maxPrice),
    })
  }

  return (
    <form onSubmit={apply} className="flex flex-col gap-4">
      <FormField id="filter-cpu" label="CPU" placeholder="e.g. i7, Ryzen 7" maxLength={100} value={text.cpu} onChange={set('cpu')} />
      <div className="grid grid-cols-2 gap-3">
        <FormField id="filter-min" label="Min price" type="number" min={0} inputMode="decimal" value={text.minPrice} onChange={set('minPrice')} />
        <FormField id="filter-max" label="Max price" type="number" min={0} inputMode="decimal" value={text.maxPrice} onChange={set('maxPrice')} error={priceError} />
      </div>
      <Button type="submit">Apply</Button>
    </form>
  )
}
