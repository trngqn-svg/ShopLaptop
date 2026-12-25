import { Banknote } from 'lucide-react'
import type { OrderStatus } from '../../types/orders'

// Every order is cash on delivery (docs/api/orders.md).
export function PaymentMethod({ status }: { status: OrderStatus }) {
  const unpaid = status !== 'Cancelled' && status !== 'Delivered'
  return (
    <section aria-labelledby="payment-heading" className="rounded-card bg-surface p-6 shadow-card">
      <h2 id="payment-heading" className="mb-3 text-lg font-semibold">Payment method</h2>
      <div className="flex items-start gap-3 text-sm">
        <Banknote aria-hidden="true" className="size-5 shrink-0 text-primary" />
        <div>
          <p className="font-medium">Cash on delivery (COD)</p>
          {unpaid && <p className="text-ink-muted">Pay when your order arrives</p>}
        </div>
      </div>
    </section>
  )
}
