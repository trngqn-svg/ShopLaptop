import { PackageX } from 'lucide-react'
import { useEffect } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router'
import { ApiError } from '../../api/client'
import { buttonClass } from '../../components/buttonClass'
import { EmptyState } from '../../components/EmptyState'
import { ErrorState } from '../../components/ErrorState'
import { SummaryCard } from '../../components/SummaryCard'
import { useAuth } from '../../hooks/useAuth'
import { useOrder } from '../../hooks/useOrders'
import { errorMessage } from '../../lib/problem'
import { CancelOrderButton } from './CancelOrderButton'
import { OrderConfirmation } from './OrderConfirmation'
import { OrderDetailSkeleton } from './OrderDetailSkeleton'
import { OrderHeader } from './OrderHeader'
import { OrderItems } from './OrderItems'
import { orderGrid, orderPage } from './orderLayout'
import type { OrderPageState } from './orderNavigation'
import { OrderStatusTimeline } from './OrderStatusTimeline'
import { PaymentMethod } from './PaymentMethod'
import { ShippingInformation } from './ShippingInformation'
import { useJustPlaced } from './useJustPlaced'

// /orders/:id, the customer's view. Admins open other people's orders on AdminOrderDetailPage.
export function OrderDetailPage() {
  const id = Number(useParams().id)
  const { user, isAdmin } = useAuth()
  const { state } = useLocation()
  const order = useOrder(id)
  const justPlaced = useJustPlaced(id)

  // The list and checkout pages may have been scrolled down.
  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [id])

  if (!Number.isInteger(id) || (order.error instanceof ApiError && order.error.status === 404))
    return (
      <EmptyState
        icon={PackageX}
        title="Order not found"
        message="It doesn’t exist, or this account can’t open it."
        action={<Link to="/orders" className={buttonClass('primary')}>Back to orders</Link>}
      />
    )
  if (order.isPending) return <OrderDetailSkeleton />
  if (order.isError) return <ErrorState title="We couldn’t load this order" message={errorMessage(order.error)} onRetry={() => order.refetch()} retrying={order.isFetching} />

  const o = order.data
  const isOwner = user?.id === o.userId
  if (isAdmin && !isOwner) return <Navigate to={`/admin/orders/${o.id}`} replace />

  return (
    <article className={orderPage}>
      {justPlaced ? (
        <OrderConfirmation order={o} />
      ) : (
        <OrderHeader order={o} cameFromList={(state as OrderPageState | null)?.fromList === true} />
      )}
      <div className={orderGrid}>
        <div className="flex min-w-0 flex-col gap-6">
          <OrderStatusTimeline order={o} />
          <OrderItems items={o.items} />
          <ShippingInformation order={o} />
        </div>
        <aside aria-label="Order summary" className="flex h-fit flex-col gap-6 lg:sticky lg:top-24">
          <SummaryCard subtotal={o.subtotal} discount={o.discount} promotionCode={o.promotionCode} total={o.total} totalLabel="Total amount" />
          <PaymentMethod status={o.status} />
        </aside>
      </div>
      {isOwner && !justPlaced && o.status === 'Pending' && (
        <div className="flex flex-wrap items-center gap-x-2 text-sm text-ink-muted">
          You can cancel this order until the shop confirms it.
          <CancelOrderButton orderId={o.id} />
        </div>
      )}
    </article>
  )
}
