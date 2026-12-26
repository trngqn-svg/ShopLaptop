import { Clock, MessageSquareWarning, PackageX, TriangleAlert } from 'lucide-react'
import { ErrorState } from '../../../components/ErrorState'
import { SkeletonBar } from '../../../components/SkeletonBar'
import { StockBadge } from '../../../components/StockBadge'
import { useDashboard } from '../../../hooks/useDashboard'
import { useListParams } from '../../../hooks/useListParams'
import { errorMessage } from '../../../lib/problem'
import type { DashboardDays } from '../../../types/dashboard'
import { AdminPageHeader } from '../AdminPageHeader'
import { StatCards } from '../StatCards'
import { ProductListCard } from './ProductListCard'
import { RecentOrders } from './RecentOrders'
import { SalesSection } from './SalesSection'

const DAYS: DashboardDays[] = [7, 30, 90]

export function AdminDashboardPage() {
  const { get, set } = useListParams()
  const days = DAYS.find((d) => String(d) === get('days')) ?? 30
  const dashboard = useDashboard(days)

  const content = () => {
    if (dashboard.isPending)
      return (
        <div role="status" className="flex animate-pulse flex-col gap-6 motion-reduce:animate-none">
          <span className="sr-only">Loading…</span>
          <SkeletonBar className="h-16 w-full" />
          <SkeletonBar className="h-72 w-full" />
          <SkeletonBar className="h-72 w-full" />
        </div>
      )
    if (!dashboard.data)
      return <ErrorState title="We couldn’t load the dashboard" message={errorMessage(dashboard.error)} onRetry={() => dashboard.refetch()} retrying={dashboard.isFetching} />

    const { attention, sales } = dashboard.data
    return (
      <>
        <section aria-labelledby="attention-heading" className="flex flex-col gap-4">
          <h2 id="attention-heading" className="text-lg font-semibold">Needs Attention</h2>
          <StatCards
            stats={[
              { label: 'Pending Orders', value: attention.pendingOrders, icon: Clock, tone: 'bg-warning-soft text-warning', highlight: attention.pendingOrders > 0, to: '/admin/orders?status=Pending' },
              { label: 'Recheck Requests', value: attention.recheckRequests, icon: MessageSquareWarning, tone: 'bg-warning-soft text-warning', highlight: attention.recheckRequests > 0, to: '/admin/reviews?show=recheck' },
              { label: 'Low Stock', value: attention.lowStock, icon: TriangleAlert, tone: 'bg-warning-soft text-warning', to: '/admin/products?tab=low-stock' },
              { label: 'Out of Stock', value: attention.outOfStock, icon: PackageX, tone: 'bg-danger-soft text-danger', to: '/admin/products?tab=out-of-stock' },
            ]}
          />
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <RecentOrders />
            <ProductListCard
              title="Lowest Stock"
              products={attention.lowestStock.map((p) => ({ ...p, detail: <StockBadge stock={p.stock} /> }))}
              emptyText="Every product has enough stock."
            />
          </div>
        </section>
        <SalesSection sales={sales} days={days} busy={dashboard.isPlaceholderData} onDaysChange={(value) => set({ days: value })} />
      </>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="Dashboard" description="What needs your attention, and how the shop is selling." />
      {content()}
    </div>
  )
}
