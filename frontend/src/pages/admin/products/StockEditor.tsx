import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { updateProductStock } from '../../../api/products'
import { Button } from '../../../components/Button'
import { errorMessage } from '../../../lib/problem'

// Sets the absolute stock count (docs/api/products.md, updateProductStock).
export function StockEditor({ productId, stock }: { productId: number; stock: number }) {
  const queryClient = useQueryClient()
  const [value, setValue] = useState(String(stock))
  const save = useMutation({
    mutationFn: (n: number) => updateProductStock(productId, n),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
  })
  const n = Number(value)
  const valid = value !== '' && Number.isInteger(n) && n >= 0

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (valid && n !== stock) save.mutate(n)
  }

  return (
    <form onSubmit={submit} className="flex items-center gap-2">
      <label htmlFor={`stock-${productId}`} className="sr-only">Stock</label>
      <input id={`stock-${productId}`} type="number" min={0} value={value} onChange={(e) => setValue(e.target.value)} aria-invalid={!valid || undefined} className="w-20 rounded-control border border-border px-2 py-1 text-sm tabular-nums aria-invalid:border-danger" />
      <Button type="submit" variant="secondary" className="px-2 py-1" disabled={!valid || n === stock || save.isPending}>Save</Button>
      {save.isError && <span role="alert" className="text-xs text-danger">{errorMessage(save.error)}</span>}
    </form>
  )
}
