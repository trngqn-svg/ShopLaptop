import { useState } from 'react'
import { Button } from '../../components/Button'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { useOrderUpdate } from '../../hooks/useOrderUpdate'
import type { OrderDto } from '../../types/orders'

interface Props {
  orderId: number
  cancel: (id: number) => Promise<OrderDto> // customers and admins use different endpoints
}

export function CancelOrderButton({ orderId, cancel }: Props) {
  const [open, setOpen] = useState(false)
  const { update, isPending } = useOrderUpdate({
    orderId,
    send: () => cancel(orderId),
    done: () => `Order #${orderId} was cancelled`,
    failed: 'We couldn’t cancel the order',
  })

  return (
    <>
      <Button variant="dangerGhost" onClick={() => setOpen(true)}>Cancel order</Button>
      <ConfirmDialog
        open={open}
        busy={isPending}
        title="Cancel order?"
        text="The order won’t be delivered. This can’t be undone; to get the items later, you would place a new order."
        confirmLabel="Cancel order"
        busyLabel="Cancelling…"
        cancelLabel="Keep order"
        onConfirm={() => update(undefined, () => setOpen(false))}
        onClose={() => setOpen(false)}
      />
    </>
  )
}
