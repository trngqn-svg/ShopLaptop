import { Link, useParams, useSearchParams } from 'react-router'
import { ApiError } from '../../api/client'
import { buttonClass } from '../../components/buttonClass'
import { EmptyState } from '../../components/EmptyState'
import { ErrorState } from '../../components/ErrorState'
import { LoadingState } from '../../components/LoadingState'
import { OrderStatusBadge } from '../../components/OrderStatusBadge'
import { PriceTag } from '../../components/PriceTag'
import { useOrder } from '../../hooks/useOrders'
import { formatDate } from '../../lib/format'
import { OrderActions } from './OrderActions'

export function OrderDetailPage() {
  const id = Number(useParams().id)
  const [params] = useSearchParams()
  const order = useOrder(id)

  if (!Number.isInteger(id) || (order.error instanceof ApiError && order.error.status === 404))
    return <EmptyState title="Order not found" action={<Link to="/" className={buttonClass('secondary')}>Back to the shop</Link>} />
  if (order.isPending) return <LoadingState label="Loading order…" />
  if (order.isError) return <ErrorState title="We couldn’t load this order" message={order.error.message} onRetry={() => order.refetch()} retrying={order.isFetching} />

  const o = order.data
  return (
    <article className="mx-auto flex w-full max-w-3xl flex-col gap-6">
      {params.get('placed') && (
        <div role="status" className="rounded-card bg-primary-soft p-5">
          <p className="font-semibold text-primary">Thank you! Your order has been placed.</p>
          <p className="text-sm text-ink-muted">You will pay <PriceTag value={o.total} size="sm" /> in cash when it arrives.</p>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">Order #{o.id}</h1>
        <OrderStatusBadge status={o.status} />
      </div>
      <OrderActions order={o} />
      <section className="rounded-card bg-surface p-6 shadow-card">
        <table className="w-full text-sm">
          <caption className="sr-only">Items</caption>
          <thead className="text-left text-ink-muted">
            <tr><th className="pb-2 font-medium">Laptop</th><th className="pb-2 text-right font-medium">Qty</th><th className="pb-2 text-right font-medium">Price</th></tr>
          </thead>
          <tbody>
            {o.items.map((item) => (
              <tr key={item.productId} className="border-t border-border">
                <td className="py-2">{item.productName}</td>
                <td className="py-2 text-right tabular-nums">{item.quantity}</td>
                <td className="py-2 text-right"><PriceTag value={item.lineTotal} size="sm" /></td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr className="border-t border-border">
              <th scope="row" colSpan={2} className="pt-3 text-left font-semibold">Total</th>
              <td className="pt-3 text-right"><PriceTag value={o.total} /></td>
            </tr>
          </tfoot>
        </table>
      </section>
      <section className="rounded-card bg-surface p-6 text-sm shadow-card">
        <h2 className="mb-2 font-semibold">Ship to</h2>
        <p>{o.shippingName} · {o.shippingPhone} · {o.customerEmail}</p>
        <p className="text-ink-muted">{o.shippingAddress}</p>
        <p className="mt-2 text-ink-muted">Placed {formatDate(o.createdAt)}</p>
      </section>
    </article>
  )
}
