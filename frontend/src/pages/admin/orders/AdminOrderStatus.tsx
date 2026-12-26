import { CircleX } from 'lucide-react'
import { OrderSteps } from '../../../components/OrderSteps'
import type { OrderStatus } from '../../../types/orders'
import { SectionCard } from '../SectionCard'

const TEXTS: Record<OrderStatus, string> = {
  Pending: 'This order is awaiting confirmation.',
  Confirmed: 'This order is confirmed and ready to ship.',
  Shipping: 'This order is on its way to the customer.',
  Delivered: 'This order was delivered. Nothing is left to do.',
  Cancelled: 'This order was cancelled and its items went back to stock.',
}

export function AdminOrderStatus({ status }: { status: OrderStatus }) {
  return (
    <SectionCard title="Order Status">
      {status === 'Cancelled' ? (
        <div className="flex items-start gap-3 text-sm">
          <CircleX aria-hidden="true" className="size-5 shrink-0 text-danger" />
          <div>
            <p className="font-semibold text-danger">Cancelled</p>
            <p className="text-ink-muted">{TEXTS.Cancelled}</p>
          </div>
        </div>
      ) : (
        <>
          <OrderSteps status={status} firstLabel="Pending" />
          <p className="text-sm text-ink-muted">{TEXTS[status]}</p>
        </>
      )}
    </SectionCard>
  )
}
