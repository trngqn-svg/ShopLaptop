import { CancelledOrder } from '../../../components/CancelledOrder'
import { OrderSteps } from '../../../components/OrderSteps'
import type { OrderDto, OrderStatus } from '../../../types/orders'
import { SectionCard } from '../SectionCard'

const TEXTS: Record<OrderStatus, string> = {
  Pending: 'This order is awaiting confirmation.',
  Confirmed: 'This order is confirmed and ready to ship.',
  Shipping: 'This order is on its way to the customer.',
  Delivered: 'This order was delivered. Nothing is left to do.',
  Cancelled: 'This order was cancelled and its items went back to stock.',
}

export function AdminOrderStatus({ order: { status, statusHistory: history } }: { order: OrderDto }) {
  return (
    <SectionCard title="Order Status">
      {status === 'Cancelled' ? (
        <CancelledOrder history={history} customer="the customer" text={TEXTS.Cancelled} />
      ) : (
        <>
          <OrderSteps status={status} history={history} firstLabel="Pending" />
          <p className="text-sm text-ink-muted">{TEXTS[status]}</p>
        </>
      )}
    </SectionCard>
  )
}
