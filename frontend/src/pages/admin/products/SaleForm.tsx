import { useEffect, useState, type FormEvent } from 'react'
import { updateProductSale } from '../../../api/products'
import { Button } from '../../../components/Button'
import { FormField } from '../../../components/FormField'
import { useAdminMutation } from '../../../hooks/useAdminMutation'
import { fieldErrors } from '../../../lib/problem'
import type { ProductSaleDto } from '../../../types/catalog'
import { SectionCard } from '../SectionCard'

// <input type="datetime-local"> works in the browser's time zone; the API works in UTC.
const toInput = (iso: string | null) => {
  if (!iso) return ''
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}
const toIso = (local: string) => (local ? new Date(local).toISOString() : null)

interface Props {
  productId: number
  sale: ProductSaleDto
  onDirtyChange: (dirty: boolean) => void
}

// Saved on its own, apart from the product form (docs/api/products.md, updateProductSale).
export function SaleForm({ productId, sale, onDirtyChange }: Props) {
  const [saved, setSaved] = useState({
    isEnabled: sale.isEnabled,
    salePrice: sale.salePrice === null ? '' : String(sale.salePrice),
    startsAt: toInput(sale.startsAt),
    endsAt: toInput(sale.endsAt),
  })
  const [v, setV] = useState(saved)
  const save = useAdminMutation({
    send: (values: typeof v) =>
      updateProductSale(productId, {
        isEnabled: values.isEnabled,
        salePrice: values.salePrice === '' ? null : Number(values.salePrice),
        startsAt: toIso(values.startsAt),
        endsAt: toIso(values.endsAt),
      }),
    refresh: ['products', 'product'],
    done: () => 'The sale was saved',
    failed: 'We couldn’t save the sale',
  })
  const dirty = JSON.stringify(v) !== JSON.stringify(saved)
  useEffect(() => onDirtyChange(dirty), [dirty, onDirtyChange])

  const errors = fieldErrors(save.error)
  const change = (changes: Partial<typeof v>) => {
    setV({ ...v, ...changes })
    save.reset() // the old error no longer describes the form
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!save.isPending) save.mutate(v, { onSuccess: () => setSaved(v) })
  }

  return (
    <form onSubmit={submit} noValidate className="lg:col-start-2">
      <SectionCard title="Sale">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" className="size-4 accent-primary" checked={v.isEnabled} onChange={(e) => change({ isEnabled: e.target.checked })} />
          Sale is on
        </label>
        <FormField id="s-price" label="Sale price (VND)" type="number" min={1} step="1" value={v.salePrice} error={errors.salePrice} onChange={(e) => change({ salePrice: e.target.value })} />
        <FormField id="s-start" label="Starts (optional)" type="datetime-local" hint="Your local time. Empty = starts now." value={v.startsAt} error={errors.startsAt} onChange={(e) => change({ startsAt: e.target.value })} />
        <FormField id="s-end" label="Ends (optional)" type="datetime-local" hint="Empty = until you turn it off." value={v.endsAt} error={errors.endsAt} onChange={(e) => change({ endsAt: e.target.value })} />
        <Button type="submit" variant="outline" loading={save.isPending} disabled={!dirty}>{save.isPending ? 'Saving…' : 'Save sale'}</Button>
      </SectionCard>
    </form>
  )
}
