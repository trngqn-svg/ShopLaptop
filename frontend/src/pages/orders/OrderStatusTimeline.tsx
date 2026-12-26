import { CircleX } from 'lucide-react'
import { OrderSteps } from '../../components/OrderSteps'
import type { OrderStatus } from '../../types/orders'

const TEXTS = {
  Pending: 'We’ve received your order. The shop will confirm it next.',
  Confirmed: 'The shop has confirmed your order. Next, it goes out for delivery.',
  Shipping: 'Your order is on its way to you.',
  Delivered: 'Your order has been delivered.',
}

export function OrderStatusTimeline({ status }: { status: OrderStatus }) {
  return (
    <section aria-labelledby="progress-heading" className="rounded-card bg-surface p-6 shadow-card">
      <h2 id="progress-heading" className="mb-4 text-lg font-semibold">Order status</h2>
      {status === 'Cancelled' ? (
        <div className="flex items-start gap-3 text-sm">
          <CircleX aria-hidden="true" className="size-6 shrink-0 text-danger" />
          <div>
            <p className="font-semibold text-danger">Cancelled</p>
            <p className="text-ink-muted">This order was cancelled. It won’t be delivered and there is nothing to pay.</p>
          </div>
        </div>
      ) : (
        <>
          <OrderSteps status={status} firstLabel="Order placed" />
          <p className="mt-6 text-sm text-ink-muted">{TEXTS[status]}</p>
        </>
      )}
    </section>
  )
}
