import { useMutation, useQueryClient } from '@tanstack/react-query'
import { cancelOrder, updateOrderStatus } from '../../api/orders'
import { Button } from '../../components/Button'
import { ErrorState } from '../../components/ErrorState'
import { useAuth } from '../../hooks/useAuth'
import { NEXT_STATUSES } from '../../lib/orderStatus'
import { errorMessage } from '../../lib/problem'
import type { OrderDto, OrderStatus } from '../../types/orders'

// Owner: cancel while Pending. Admin: move the order along the transition table.
export function OrderActions({ order }: { order: OrderDto }) {
  const { user } = useAuth()
  const queryClient = useQueryClient()
  const done = (updated: OrderDto) => {
    queryClient.setQueryData(['orders', updated.id], updated)
    queryClient.invalidateQueries({ queryKey: ['orders', 'list'] })
    queryClient.invalidateQueries({ queryKey: ['products'] }) // cancelling returns stock
  }
  const cancel = useMutation({ mutationFn: () => cancelOrder(order.id), onSuccess: done })
  const move = useMutation({ mutationFn: (status: OrderStatus) => updateOrderStatus(order.id, status), onSuccess: done })

  const isAdmin = user?.roles.includes('Admin') ?? false
  const isOwner = user?.id === order.userId
  const nextStatuses = NEXT_STATUSES[order.status]
  const busy = cancel.isPending || move.isPending
  const error = cancel.error ?? move.error

  if (!(isOwner && order.status === 'Pending') && !(isAdmin && nextStatuses.length > 0)) return null

  return (
    <section aria-label="Order actions" className="flex flex-col gap-3 rounded-card bg-surface p-6 shadow-card">
      {error && <ErrorState title={errorMessage(error)} />}
      <div className="flex flex-wrap gap-3">
        {isAdmin &&
          nextStatuses.map((status) => (
            <Button
              key={status}
              variant={status === 'Cancelled' ? 'danger' : 'primary'}
              disabled={busy}
              onClick={() => (status !== 'Cancelled' || confirm(`Cancel order #${order.id}? Stock will be returned.`)) && move.mutate(status)}
            >
              Mark as {status.toLowerCase()}
            </Button>
          ))}
        {!isAdmin && isOwner && order.status === 'Pending' && (
          <Button variant="danger" disabled={busy} onClick={() => confirm(`Cancel order #${order.id}?`) && cancel.mutate()}>
            Cancel order
          </Button>
        )}
      </div>
    </section>
  )
}
