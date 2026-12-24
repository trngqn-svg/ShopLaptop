import { useSearchParams } from 'react-router'
import { useOrders } from '../hooks/useOrders'
import { ORDER_STATUSES } from '../lib/orderStatus'
import type { OrderStatus } from '../types/orders'
import { EmptyState } from './EmptyState'
import { ErrorState } from './ErrorState'
import { LoadingState } from './LoadingState'
import { OrdersTable } from './OrdersTable'
import { Pagination } from './Pagination'
import { SelectField } from './SelectField'

const PAGE_SIZE = 20
const STATUS_OPTIONS = [{ value: '', label: 'All statuses' }, ...ORDER_STATUSES.map((s) => ({ value: s, label: s }))]

interface Props {
  title: string
  all?: boolean // admin: everyone's orders
}

// Paged order list with a status filter kept in the URL. Shared by "My orders" and the admin orders page.
export function OrderList({ title, all = false }: Props) {
  const [params, setParams] = useSearchParams()
  const page = Math.max(1, Number(params.get('page')) || 1)
  const rawStatus = params.get('status') as OrderStatus | null
  const status = rawStatus && ORDER_STATUSES.includes(rawStatus) ? rawStatus : undefined
  const orders = useOrders({ page, pageSize: PAGE_SIZE, status, all: all || undefined })

  const go = (next: { page?: number; status?: string }) => {
    const out = new URLSearchParams()
    const s = next.status ?? status ?? ''
    if (s) out.set('status', s)
    if (next.page && next.page > 1) out.set('page', String(next.page))
    setParams(out)
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">{title}</h1>
        <SelectField id="order-status" label="Status" options={STATUS_OPTIONS} value={status ?? ''} onChange={(e) => go({ status: e.target.value })} />
      </div>
      {orders.isPending ? (
        <LoadingState label="Loading orders…" />
      ) : orders.isError ? (
        <ErrorState title="We couldn’t load the orders" message={orders.error.message} onRetry={() => orders.refetch()} retrying={orders.isFetching} />
      ) : orders.data.items.length === 0 ? (
        <EmptyState title={status ? `No ${status.toLowerCase()} orders` : 'No orders yet'} />
      ) : (
        <>
          <OrdersTable orders={orders.data.items} showCustomer={all} />
          <Pagination page={orders.data.page} pageSize={orders.data.pageSize} totalCount={orders.data.totalCount} onChange={(p) => go({ page: p })} />
        </>
      )}
    </section>
  )
}
