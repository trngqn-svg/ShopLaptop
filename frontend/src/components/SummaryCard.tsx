import type { ReactNode } from 'react'
import { PriceTag } from './PriceTag'

interface Props {
  subtotal: number
  discount?: number
  total: number
  totalLabel: string
  children?: ReactNode
}

// "Order summary" on the cart and order pages.
export function SummaryCard({ subtotal, discount = 0, total, totalLabel, children }: Props) {
  return (
    <section aria-labelledby="summary-heading" className="flex flex-col gap-4 rounded-card bg-surface p-6 shadow-card">
      <h2 id="summary-heading" className="text-lg font-semibold">Order summary</h2>
      <dl className="flex flex-col gap-2 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-ink-muted">Subtotal</dt>
          <dd><PriceTag value={subtotal} size="sm" /></dd>
        </div>
        {discount > 0 && (
          <div className="flex items-center justify-between gap-4">
            <dt className="text-ink-muted">Discount</dt>
            <dd className="font-semibold">−<PriceTag value={discount} size="sm" /></dd>
          </div>
        )}
        <div className="flex items-center justify-between gap-4">
          <dt className="text-ink-muted">Shipping</dt>
          {/* Orders have no shipping fee (docs/api/orders.md, Money). */}
          <dd className="text-base font-semibold">Free</dd>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 border-t border-border pt-4">
          <dt className="text-base font-semibold">{totalLabel}</dt>
          <dd className="ml-auto"><PriceTag value={total} size="total" /></dd>
        </div>
      </dl>
      {children}
    </section>
  )
}
