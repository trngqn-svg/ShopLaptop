import { EmptyState } from '../../components/EmptyState'
import { ErrorState } from '../../components/ErrorState'
import { LoadingState } from '../../components/LoadingState'
import { Pagination } from '../../components/Pagination'
import { SelectField } from '../../components/SelectField'
import { useOrderFilters } from '../../hooks/useOrderFilters'
import { useOrders } from '../../hooks/useOrders'
import { ORDER_STATUSES } from '../../lib/orderStatus'
import type { OrderStatus } from '../../types/orders'
import { OrdersTable } from './OrdersTable'

const STATUS_OPTIONS = [{ value: '', label: 'All statuses' }, ...ORDER_STATUSES.map((s) => ({ value: s, label: s }))]

export function AdminOrdersPage() {
  const { page, status, go } = useOrderFilters()
  const orders = useOrders({ page, pageSize: 20, status, all: true })

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">All orders</h1>
        <SelectField id="order-status" label="Status" options={STATUS_OPTIONS} value={status ?? ''} onChange={(e) => go((e.target.value || undefined) as OrderStatus | undefined)} />
      </div>
      {orders.isPending ? (
        <LoadingState label="Loading orders…" />
      ) : orders.isError ? (
        <ErrorState title="We couldn’t load the orders" message={orders.error.message} onRetry={() => orders.refetch()} retrying={orders.isFetching} />
      ) : orders.data.items.length === 0 ? (
        <EmptyState title={status ? `No ${status.toLowerCase()} orders` : 'No orders yet'} />
      ) : (
        <>
          <OrdersTable orders={orders.data.items} />
          <Pagination page={orders.data.page} pageSize={orders.data.pageSize} totalCount={orders.data.totalCount} onChange={(p) => go(status, p)} />
        </>
      )}
    </section>
  )
}
