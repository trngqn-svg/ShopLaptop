import { updateOrderStatus } from '../../api/orders'
import { Button } from '../../components/Button'
import { useOrderUpdate } from '../../hooks/useOrderUpdate'
import { NEXT_STATUSES } from '../../lib/orderStatus'
import type { OrderDto, OrderStatus } from '../../types/orders'
import { CancelOrderButton } from './CancelOrderButton'

// Admin only: moves the order along the transition table.
export function AdminOrderActions({ order }: { order: OrderDto }) {
  const { update, isPending } = useOrderUpdate({
    orderId: order.id,
    send: (status: OrderStatus) => updateOrderStatus(order.id, status),
    done: (updated) => `Order #${updated.id} is now ${updated.status.toLowerCase()}`,
    failed: 'We couldn’t change the status',
  })
  const next = NEXT_STATUSES[order.status]
  if (next.length === 0) return null

  return (
    <section aria-label="Admin actions" className="flex flex-wrap items-center gap-3 rounded-card bg-surface p-6 shadow-card">
      <span className="mr-auto text-sm font-medium text-ink-muted">Admin actions</span>
      {next.map((status) =>
        status === 'Cancelled' ? (
          <CancelOrderButton key={status} orderId={order.id} cancel={(id) => updateOrderStatus(id, 'Cancelled')} />
        ) : (
          <Button key={status} loading={isPending} onClick={() => update(status)}>Mark as {status.toLowerCase()}</Button>
        ),
      )}
    </section>
  )
}
