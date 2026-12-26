import { useState } from 'react'
import { FormField } from '../../../components/FormField'
import { SelectField } from '../../../components/SelectField'
import { useCatalogOptions } from '../../../hooks/useCatalogOptions'
import type { ProductDto } from '../../../types/catalog'
import { SectionCard } from '../SectionCard'
import type { ProductFieldProps } from './productFormValues'
import { StockEditor } from './StockEditor'

const STATUS_OPTIONS = [
  { value: 'true', label: 'Active: customers can buy it' },
  { value: 'false', label: 'Hidden: only admins see it' },
]

const options = (items: { id: number; name: string }[]) => [{ value: '', label: 'Choose…' }, ...items.map((i) => ({ value: String(i.id), label: i.name }))]

export function ProductSideFields({ field, product }: { field: ProductFieldProps; product?: ProductDto }) {
  const { brands, categories } = useCatalogOptions()
  const [editingStock, setEditingStock] = useState(false)
  return (
    <div className="flex flex-col gap-6">
      <SectionCard title="Status">
        <SelectField id="p-status" label="Visibility" layout="stacked" options={STATUS_OPTIONS} {...field('isActive')} />
      </SectionCard>
      <SectionCard title="Organization">
        <SelectField id="p-brand" label="Brand" layout="stacked" options={options(brands)} {...field('brandId')} />
        <SelectField id="p-category" label="Category" layout="stacked" options={options(categories)} {...field('categoryId')} />
      </SectionCard>
      <SectionCard title="Pricing & Inventory">
        <FormField id="p-price" label="Price (VND)" type="number" min={1} step="1" placeholder="e.g. 25000000" {...field('price')} />
        {product ? (
          <div>
            <h3 className="mb-1 text-sm font-medium">Stock</h3>
            <StockEditor productId={product.id} name={product.name} stock={product.stock} editing={editingStock} onEditingChange={setEditingStock} />
            <p className="mt-1 text-xs text-ink-muted">Saved on its own, right away.</p>
          </div>
        ) : (
          <FormField id="p-stock" label="Initial stock" type="number" min={0} step="1" placeholder="0" {...field('stock')} />
        )}
      </SectionCard>
    </div>
  )
}
