import { SkeletonBar } from '../../components/SkeletonBar'
import { OrderItemsSkeleton } from './OrderItemsSkeleton'

export function OrderListSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Loading your orders…</span>
      {[1, 2, 3].map((i) => (
        <div key={i} className="rounded-card bg-surface shadow-card">
          <div className="flex animate-pulse justify-between border-b border-border px-4 py-4 motion-reduce:animate-none sm:px-6">
            <SkeletonBar className="h-11 w-48" />
            <SkeletonBar className="h-5 w-20" />
          </div>
          <div className="px-4 sm:px-6"><OrderItemsSkeleton rows={1} /></div>
          <div className="flex animate-pulse justify-between border-t border-border px-4 py-4 motion-reduce:animate-none sm:px-6">
            <SkeletonBar className="h-9 w-36" />
            <SkeletonBar className="h-9 w-44" />
          </div>
        </div>
      ))}
    </div>
  )
}
