import { PriceSummary } from '../../../components/PriceSummary'
import type { OrderDto } from '../../../types/orders'
import { SectionCard } from '../SectionCard'

// A sale is already in the line prices; the discount is the promotion code's (docs/api/orders.md).
export function AdminOrderSummary({ order }: { order: OrderDto }) {
  return (
    <SectionCard title="Order Summary">
      <PriceSummary subtotal={order.subtotal} discount={order.discount} promotionCode={order.promotionCode} total={order.total} totalLabel="Total" />
    </SectionCard>
  )
}
