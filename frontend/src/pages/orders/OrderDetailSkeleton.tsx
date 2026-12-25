import { SkeletonBar } from '../../components/SkeletonBar'
import { OrderItemsSkeleton } from './OrderItemsSkeleton'
import { orderGrid, orderPage } from './orderLayout'

export function OrderDetailSkeleton() {
  return (
    <div role="status" className={orderPage}>
      <span className="sr-only">Loading order…</span>
      <div className="flex animate-pulse flex-col gap-4 motion-reduce:animate-none">
        <SkeletonBar className="h-5 w-32" />
        <SkeletonBar className="h-13 w-56" />
      </div>
      <div className={orderGrid}>
        <div className="flex flex-col gap-6">
          <div className="animate-pulse rounded-card bg-surface p-6 shadow-card motion-reduce:animate-none"><SkeletonBar className="h-40 w-full" /></div>
          <div className="rounded-card bg-surface px-6 py-2 shadow-card"><OrderItemsSkeleton rows={2} /></div>
        </div>
        <div className="h-fit animate-pulse rounded-card bg-surface p-6 shadow-card motion-reduce:animate-none"><SkeletonBar className="h-40 w-full" /></div>
      </div>
    </div>
  )
}
