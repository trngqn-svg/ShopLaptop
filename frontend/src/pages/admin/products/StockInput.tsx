import { Check, LoaderCircle, X } from 'lucide-react'
import { useEffect, useRef, useState, type KeyboardEvent } from 'react'
import { updateProductStock } from '../../../api/products'
import { FieldError } from '../../../components/FieldError'
import { useAdminMutation } from '../../../hooks/useAdminMutation'

const iconButton = 'cursor-pointer rounded-control p-1.5 transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50'

interface Props {
  productId: number
  name: string
  stock: number
  onClose: () => void
}

// Sets a new absolute count (docs/api/products.md, updateProductStock). Not a <form>: it also sits inside the product form.
export function StockInput({ productId, name, stock, onClose }: Props) {
  const [value, setValue] = useState(String(stock))
  const input = useRef<HTMLInputElement>(null)
  const save = useAdminMutation({
    send: (n: number) => updateProductStock(productId, n),
    refresh: ['products', 'product'],
    done: (_, n) => `Stock of ${name} is now ${n}`,
    failed: 'We couldn’t change the stock',
  })
  const valid = /^\d+$/.test(value.trim())
  const errorId = `stock-${productId}-error`

  useEffect(() => {
    input.current?.focus({ preventScroll: true })
    input.current?.select()
  }, [])

  const submit = () => {
    if (!valid || save.isPending) return
    if (Number(value) === stock) onClose()
    else save.mutate(Number(value), { onSuccess: onClose })
  }
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      submit()
    } else if (e.key === 'Escape' && !save.isPending) onClose()
  }

  return (
    <div>
      <div className="flex items-center gap-1">
        <input
          ref={input}
          inputMode="numeric"
          maxLength={9}
          aria-label={`Stock of ${name}`}
          aria-invalid={!valid || undefined}
          aria-describedby={valid ? undefined : errorId}
          value={value}
          readOnly={save.isPending}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={onKeyDown}
          className="w-16 rounded-control border border-border bg-surface px-2 py-1 text-base tabular-nums outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 aria-invalid:border-danger sm:text-sm"
        />
        <button type="button" aria-label="Save stock" title="Save stock" aria-busy={save.isPending} disabled={!valid || save.isPending} onClick={submit} className={`${iconButton} text-success hover:bg-success-soft`}>
          {save.isPending ? <LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" /> : <Check aria-hidden="true" className="size-4" />}
        </button>
        <button type="button" aria-label="Cancel" title="Cancel" disabled={save.isPending} onClick={onClose} className={`${iconButton} text-ink-muted hover:bg-border hover:text-ink`}>
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
      {!valid && <FieldError id={errorId}>Use a whole number, 0 or more.</FieldError>}
    </div>
  )
}
