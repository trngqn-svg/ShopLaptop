import { EmptyState } from '../../components/EmptyState'
import { ErrorState } from '../../components/ErrorState'
import { useOrderFilters } from '../../hooks/useOrderFilters'
import { useOrders } from '../../hooks/useOrders'
import { errorMessage } from '../../lib/problem'
import { OrderStatusTabs } from '../orders/OrderStatusTabs'
import { AdminPageHeader } from './AdminPageHeader'
import { ListFooter } from './ListFooter'
import { OrdersTable } from './OrdersTable'

export function AdminOrdersPage() {
  const { page, status, go } = useOrderFilters()
  const orders = useOrders({ page, pageSize: 20, status, all: true })

  const table = () => {
    if (orders.isPending) return <OrdersTable />
    if (!orders.data)
      return <ErrorState title="We couldn’t load the orders" message={errorMessage(orders.error)} onRetry={() => orders.refetch()} retrying={orders.isFetching} />
    if (orders.data.items.length === 0)
      return orders.isPlaceholderData ? <OrdersTable /> : <EmptyState title={status ? `No ${status.toLowerCase()} orders` : 'No orders yet'} />
    return (
      <>
        <OrdersTable orders={orders.data.items} busy={orders.isPlaceholderData} />
        <ListFooter page={orders.data.page} pageSize={orders.data.pageSize} totalCount={orders.data.totalCount} onChange={(p) => go(status, p)} />
      </>
    )
  }

  return (
    <section className="flex flex-col gap-6">
      <AdminPageHeader title="Orders" description="Follow every order and move it through its statuses." />
      <OrderStatusTabs selected={status} />
      {table()}
    </section>
  )
}
