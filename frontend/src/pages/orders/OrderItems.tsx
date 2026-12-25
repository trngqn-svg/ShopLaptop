import type { OrderItemDto } from '../../types/orders'
import { OrderItemRow } from './OrderItemRow'

export function OrderItems({ items }: { items: OrderItemDto[] }) {
  return (
    <section aria-labelledby="items-heading" className="rounded-card bg-surface px-6 pt-6 pb-2 shadow-card">
      <h2 id="items-heading" className="text-lg font-semibold">Items</h2>
      <ul className="divide-y divide-border">
        {items.map((item) => <OrderItemRow key={item.productId} item={item} />)}
      </ul>
    </section>
  )
}
