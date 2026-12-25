import { useState } from 'react'
import { Button } from '../../components/Button'
import { useOrderUpdate } from '../../hooks/useOrderUpdate'
import type { OrderDto } from '../../types/orders'
import { CancelOrderDialog } from './CancelOrderDialog'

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
      <CancelOrderDialog open={open} busy={isPending} onConfirm={() => update(undefined, () => setOpen(false))} onClose={() => setOpen(false)} />
    </>
  )
}
