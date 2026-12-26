import { CircleCheck, ClipboardList, Clock, SearchX, Truck } from 'lucide-react'
import { Button } from '../../../components/Button'
import { EmptyState } from '../../../components/EmptyState'
import { ErrorState } from '../../../components/ErrorState'
import { FilterTabs } from '../../../components/FilterTabs'
import { errorMessage } from '../../../lib/problem'
import { AdminPageHeader } from '../AdminPageHeader'
import { ListFooter } from '../ListFooter'
import { StatCards } from '../StatCards'
import { OrderFilters } from './OrderFilters'
import { OrdersTable } from './OrdersTable'
import { useAdminOrders } from './useAdminOrders'

export function AdminOrdersPage() {
  const list = useAdminOrders()
  const { orders } = list
  const counts = orders.data && list.counts

  const table = () => {
    if (orders.isPending) return <OrdersTable />
    if (!orders.data)
      return <ErrorState title="We couldn’t load the orders" message={errorMessage(orders.error)} onRetry={() => orders.refetch()} retrying={orders.isFetching} />
    if (list.totalCount === 0)
      return list.isFiltered ? (
        <EmptyState neutral icon={SearchX} title="No matching orders found." message="Try another search or a wider date range." action={<Button variant="secondary" onClick={list.clear}>Clear filters</Button>} />
      ) : (
        <EmptyState neutral icon={ClipboardList} title={list.status ? `No ${list.status.toLowerCase()} orders.` : 'No orders yet.'} message={list.status ? 'Orders with this status will show up here.' : 'Orders show up here as soon as customers place them.'} />
      )
    return (
      <>
        <OrdersTable orders={list.rows} />
        <ListFooter
          page={list.page}
          pageSize={list.pageSize}
          totalCount={list.totalCount}
          unit={list.totalCount === 1 ? 'order' : 'orders'}
          onChange={(page) => list.set({ page: String(page) })}
          onPageSize={(size) => list.set({ pageSize: String(size) })}
        />
      </>
    )
  }

  return (
    <section className="flex flex-col gap-6">
      <AdminPageHeader title="Orders" description="Manage customer orders and track fulfillment." />
      <StatCards
        stats={[
          { label: 'Total Orders', value: counts?.total, icon: ClipboardList, tone: 'bg-canvas text-ink-muted' },
          { label: 'Pending', value: counts?.pending, icon: Clock, tone: 'bg-warning-soft text-warning', highlight: !!counts?.pending },
          { label: 'Processing', hint: 'confirmed or shipping', value: counts?.processing, icon: Truck, tone: 'bg-primary-soft text-primary' },
          { label: 'Delivered', value: counts?.delivered, icon: CircleCheck, tone: 'bg-success-soft text-success' },
        ]}
      />
      <div className="flex flex-col gap-4">
        <FilterTabs label="Order status" tabs={list.tabs} />
        <OrderFilters filters={list.filters} onChange={list.set} />
        {table()}
      </div>
    </section>
  )
}
