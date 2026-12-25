import { Banknote, ShieldCheck } from 'lucide-react'
import { PriceTag } from '../../components/PriceTag'
import type { CartLine } from '../../context/cartContext'
import { CheckoutLink } from './CheckoutLink'

interface Props {
  lines: CartLine[]
  total: number // what the order would cost now, sales included
  blocked: boolean
}

export function OrderSummary({ lines, total, blocked }: Props) {
  const regularTotal = lines.reduce((sum, l) => sum + (l.regularPrice ?? l.price) * l.quantity, 0)
  const discount = regularTotal - total

  return (
    // Sticks below the header; it ends with the grid row, so it never reaches the footer.
    <aside aria-labelledby="summary-heading" className="flex h-fit flex-col gap-4 rounded-card bg-surface p-6 shadow-card lg:sticky lg:top-24">
      <h2 id="summary-heading" className="text-lg font-semibold">Order summary</h2>
      <dl className="flex flex-col gap-2 text-sm">
        <div className="flex items-center justify-between gap-4">
          <dt className="text-ink-muted">Subtotal</dt>
          <dd><PriceTag value={regularTotal} size="sm" /></dd>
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
          <dt className="text-base font-semibold">Estimated total</dt>
          <dd className="ml-auto"><PriceTag value={total} size="total" /></dd>
        </div>
      </dl>
      {blocked && <p className="text-sm font-medium text-danger">Fix the items marked in your cart to continue.</p>}
      <CheckoutLink label="Proceed to checkout" blocked={blocked} />
      <ul className="flex flex-col gap-2 text-xs text-ink-muted">
        <li className="flex gap-2">
          <Banknote aria-hidden="true" className="size-4 shrink-0" />
          Cash on delivery: you pay when your order arrives.
        </li>
        <li className="flex gap-2">
          <ShieldCheck aria-hidden="true" className="size-4 shrink-0" />
          We confirm prices and stock when you place the order.
        </li>
      </ul>
    </aside>
  )
}
