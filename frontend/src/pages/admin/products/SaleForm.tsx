import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { updateProductSale } from '../../../api/products'
import { Button } from '../../../components/Button'
import { ErrorState } from '../../../components/ErrorState'
import { FormField } from '../../../components/FormField'
import { errorMessage, fieldErrors } from '../../../lib/problem'
import type { ProductSaleDto } from '../../../types/catalog'

// <input type="datetime-local"> works in the browser's time zone; the API works in UTC.
const toInput = (iso: string | null) => {
  if (!iso) return ''
  const date = new Date(iso)
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}
const toIso = (local: string) => (local ? new Date(local).toISOString() : null)

// Saved on its own, apart from the product form (docs/api/products.md, updateProductSale).
export function SaleForm({ productId, sale }: { productId: number; sale: ProductSaleDto }) {
  const queryClient = useQueryClient()
  const [v, setV] = useState({
    isEnabled: sale.isEnabled,
    salePrice: sale.salePrice === null ? '' : String(sale.salePrice),
    startsAt: toInput(sale.startsAt),
    endsAt: toInput(sale.endsAt),
  })
  const save = useMutation({
    mutationFn: () =>
      updateProductSale(productId, {
        isEnabled: v.isEnabled,
        salePrice: v.salePrice === '' ? null : Number(v.salePrice),
        startsAt: toIso(v.startsAt),
        endsAt: toIso(v.endsAt),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['product'] })
    },
  })
  const errors = fieldErrors(save.error)
  const change = (changes: Partial<typeof v>) => {
    setV({ ...v, ...changes })
    save.reset() // the old "saved" or error message no longer describes the form
  }

  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate()
  }

  return (
    <form onSubmit={submit} aria-labelledby="sale-heading" className="grid gap-4 rounded-card bg-surface p-6 shadow-card sm:grid-cols-2" noValidate>
      <h2 id="sale-heading" className="text-lg font-semibold sm:col-span-2">Sale</h2>
      {save.error && Object.keys(errors).length === 0 && (
        <div className="sm:col-span-2"><ErrorState title={errorMessage(save.error)} /></div>
      )}
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" className="size-4 accent-primary" checked={v.isEnabled} onChange={(e) => change({ isEnabled: e.target.checked })} />
        Sale is on
      </label>
      <FormField id="s-price" label="Sale price (VND)" type="number" min={0} step="1" className="sm:col-span-2" value={v.salePrice} error={errors.salePrice} onChange={(e) => change({ salePrice: e.target.value })} />
      <FormField id="s-start" label="Starts (optional)" type="datetime-local" hint="Your local time. Empty = starts now." value={v.startsAt} error={errors.startsAt} onChange={(e) => change({ startsAt: e.target.value })} />
      <FormField id="s-end" label="Ends (optional)" type="datetime-local" hint="Empty = until you turn it off." value={v.endsAt} error={errors.endsAt} onChange={(e) => change({ endsAt: e.target.value })} />
      <div className="flex items-center gap-4 sm:col-span-2">
        <Button type="submit" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save sale'}</Button>
        <p role="status" className="text-sm text-success">{save.isSuccess && 'Sale saved.'}</p>
      </div>
    </form>
  )
}
