import { SkeletonBar } from '../../../components/SkeletonBar'
import { adminOrderGrid } from './adminOrderLayout'

const Block = ({ height }: { height: string }) => (
  <div className="rounded-card border border-border bg-surface p-5"><SkeletonBar className={`w-full ${height}`} /></div>
)

export function AdminOrderSkeleton() {
  return (
    <div role="status" className="flex animate-pulse flex-col gap-6 motion-reduce:animate-none">
      <span className="sr-only">Loading order…</span>
      <SkeletonBar className="h-20 w-56" />
      <div className={adminOrderGrid}>
        <div className="flex flex-col gap-6"><Block height="h-32" /><Block height="h-48" /></div>
        <div className="flex flex-col gap-6"><Block height="h-32" /><Block height="h-24" /><Block height="h-24" /></div>
      </div>
    </div>
  )
}
