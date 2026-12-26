import { PriceTag } from '../../../components/PriceTag'
import type { OrderDto } from '../../../types/orders'
import { SectionCard } from '../SectionCard'

// An order keeps only its line prices and its total: no shipping fee, and a sale is already in the line price (docs/api/orders.md).
export function AdminOrderSummary({ order }: { order: OrderDto }) {
  return (
    <SectionCard title="Order Summary">
      <dl className="flex flex-col gap-2 text-sm">
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <dt className="text-ink-muted">Subtotal</dt>
          <dd><PriceTag value={order.items.reduce((sum, i) => sum + i.lineTotal, 0)} size="sm" /></dd>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-4">
          <dt className="text-ink-muted">Shipping fee</dt>
          <dd className="text-base font-semibold">Free</dd>
        </div>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 border-t border-border pt-4">
          <dt className="text-base font-semibold">Total</dt>
          <dd className="ml-auto"><PriceTag value={order.total} size="total" /></dd>
        </div>
      </dl>
    </SectionCard>
  )
}
