import { CancelledOrder } from '../../components/CancelledOrder'
import { OrderSteps } from '../../components/OrderSteps'
import type { OrderDto } from '../../types/orders'

const TEXTS = {
  Pending: 'We’ve received your order. The shop will confirm it next.',
  Confirmed: 'The shop has confirmed your order. Next, it goes out for delivery.',
  Shipping: 'Your order is on its way to you.',
  Delivered: 'Your order has been delivered.',
}

export function OrderStatusTimeline({ order: { status, statusHistory: history } }: { order: OrderDto }) {
  return (
    <section aria-labelledby="progress-heading" className="rounded-card bg-surface p-6 shadow-card">
      <h2 id="progress-heading" className="mb-4 text-lg font-semibold">Order status</h2>
      {status === 'Cancelled' ? (
        <CancelledOrder history={history} customer="you" text="This order was cancelled. It won’t be delivered and there is nothing to pay." />
      ) : (
        <>
          <OrderSteps status={status} history={history} firstLabel="Order placed" />
          <p className="mt-6 text-sm text-ink-muted">{TEXTS[status]}</p>
        </>
      )}
    </section>
  )
}
