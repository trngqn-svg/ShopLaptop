import { useState } from 'react'
import { updateOrderStatus } from '../../../api/orders'
import { Button } from '../../../components/Button'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { useOrderUpdate } from '../../../hooks/useOrderUpdate'
import { NEXT_STATUSES } from '../../../lib/orderStatus'
import type { OrderDto, OrderStatus } from '../../../types/orders'

const LABELS: Partial<Record<OrderStatus, string>> = { Confirmed: 'Confirm Order', Shipping: 'Mark as Shipped', Delivered: 'Mark as Delivered' }

// Moves the order along the transition table. The two final steps ask first, because nothing can undo them.
export function OrderActions({ order }: { order: OrderDto }) {
  const [asking, setAsking] = useState<OrderStatus | null>(null)
  const { update, isPending } = useOrderUpdate({
    orderId: order.id,
    send: (status: OrderStatus) => updateOrderStatus(order.id, status),
    done: (updated) => `Order #${updated.id} is now ${updated.status.toLowerCase()}`,
    failed: 'We couldn’t change the status',
  })
  const close = () => setAsking(null)
  const next = NEXT_STATUSES[order.status]
  const forward = next.find((s) => s !== 'Cancelled')

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        {next.includes('Cancelled') && <Button variant="dangerGhost" disabled={isPending} onClick={() => setAsking('Cancelled')}>Cancel Order</Button>}
        {forward && (
          <Button
            loading={isPending && !asking}
            onClick={(e) => {
              if (e.detail > 1) return // the second click of a double-click could land on the next step's button
              if (forward === 'Delivered') setAsking(forward)
              else update(forward)
            }}
          >
            {LABELS[forward]}
          </Button>
        )}
      </div>
      <ConfirmDialog
        open={asking === 'Cancelled'}
        busy={isPending}
        title={`Cancel order #${order.id}?`}
        text="The items go back to stock and the order can’t be reopened."
        confirmLabel="Cancel order"
        busyLabel="Cancelling…"
        cancelLabel="Keep order"
        onConfirm={() => update('Cancelled', close)}
        onClose={close}
      />
      <ConfirmDialog
        open={asking === 'Delivered'}
        busy={isPending}
        tone="primary"
        title={`Mark order #${order.id} as delivered?`}
        text="Do this once the customer has the items and has paid. It can’t be undone."
        confirmLabel="Mark as delivered"
        busyLabel="Saving…"
        onConfirm={() => update('Delivered', close)}
        onClose={close}
      />
    </>
  )
}
