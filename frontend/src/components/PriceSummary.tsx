import { PriceTag } from './PriceTag'

interface Props {
  subtotal: number
  discount?: number
  promotionCode?: string | null // where the discount comes from
  total: number
  totalLabel: string
}

// Subtotal, discount, shipping and total: the same rows in the cart, at checkout and on every order page.
export function PriceSummary({ subtotal, discount = 0, promotionCode, total, totalLabel }: Props) {
  return (
    <dl className="flex flex-col gap-2 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <dt className="text-ink-muted">Subtotal</dt>
        <dd><PriceTag value={subtotal} size="sm" /></dd>
      </div>
      {discount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <dt className="text-ink-muted">Discount{promotionCode && ` (${promotionCode})`}</dt>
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
  )
}
