import { useState, type FormEvent } from 'react'
import { Button } from '../../../components/Button'
import { FormField } from '../../../components/FormField'
import { SelectField } from '../../../components/SelectField'
import { TextAreaField } from '../../../components/TextAreaField'
import { useCatalogOptions } from '../../../hooks/useCatalogOptions'
import type { ProductFormValues } from './productFormValues'

interface Props {
  initial: ProductFormValues
  isNew: boolean
  errors: Record<string, string>
  busy: boolean
  onSubmit: (values: ProductFormValues) => void
}

export function ProductForm({ initial, isNew, errors, busy, onSubmit }: Props) {
  const { brands, categories } = useCatalogOptions()
  const [v, setV] = useState(initial)
  const set = (key: keyof ProductFormValues) => (e: { target: { value: string } }) => setV({ ...v, [key]: e.target.value })
  const options = (items: { id: number; name: string }[]) => [{ value: '', label: 'Choose…' }, ...items.map((i) => ({ value: String(i.id), label: i.name }))]

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSubmit(v)
  }

  return (
    <form onSubmit={submit} className="grid gap-4 rounded-card bg-surface p-6 shadow-card sm:grid-cols-2" noValidate>
      <FormField id="p-name" label="Name" className="sm:col-span-2" maxLength={200} value={v.name} error={errors.name} onChange={set('name')} />
      <FormField id="p-sku" label="SKU" maxLength={50} value={v.sku} error={errors.sku} onChange={set('sku')} />
      <FormField id="p-price" label="Price (VND)" type="number" min={0} step="1" value={v.price} error={errors.price} onChange={set('price')} />
      <SelectField id="p-brand" label="Brand" layout="stacked" options={options(brands)} value={v.brandId} error={errors.brandId} onChange={set('brandId')} />
      <SelectField id="p-category" label="Category" layout="stacked" options={options(categories)} value={v.categoryId} error={errors.categoryId} onChange={set('categoryId')} />
      <FormField id="p-cpu" label="CPU" maxLength={100} value={v.cpu} error={errors.cpu} onChange={set('cpu')} />
      <FormField id="p-gpu" label="GPU (optional)" maxLength={100} value={v.gpu} error={errors.gpu} onChange={set('gpu')} />
      <FormField id="p-ram" label="RAM (GB)" type="number" min={1} value={v.ramGb} error={errors.ramGb} onChange={set('ramGb')} />
      <FormField id="p-storage" label="Storage (GB)" type="number" min={1} value={v.storageGb} error={errors.storageGb} onChange={set('storageGb')} />
      <FormField id="p-screen" label="Screen (inches)" type="number" min={0.1} max={99.9} step="0.1" value={v.screenInches} error={errors.screenInches} onChange={set('screenInches')} />
      {isNew ? (
        <FormField id="p-stock" label="Initial stock" type="number" min={0} value={v.stock} error={errors.stock} onChange={set('stock')} />
      ) : (
        <p className="self-end text-sm text-ink-muted">Stock is changed from the product list.</p>
      )}
      <TextAreaField id="p-description" label="Description (optional)" className="sm:col-span-2" maxLength={5000} value={v.description} error={errors.description} onChange={set('description')} />
      <TextAreaField id="p-images" label="Image URLs" className="sm:col-span-2" hint="One http(s) URL per line, up to 10. The first one is the thumbnail." value={v.imageUrls} error={errors.imageUrls} onChange={set('imageUrls')} />
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" className="size-4 accent-primary" checked={v.isActive} onChange={(e) => setV({ ...v, isActive: e.target.checked })} />
        Visible in the shop
      </label>
      <div className="sm:col-span-2">
        <Button type="submit" disabled={busy}>{busy ? 'Saving…' : isNew ? 'Create product' : 'Save changes'}</Button>
      </div>
    </form>
  )
}
