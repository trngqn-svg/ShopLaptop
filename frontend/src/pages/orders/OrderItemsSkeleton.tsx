import { SkeletonBar } from '../../components/SkeletonBar'

export function OrderItemsSkeleton({ rows }: { rows: number }) {
  return (
    <div aria-hidden="true" className="animate-pulse divide-y divide-border motion-reduce:animate-none">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="grid grid-cols-[5rem_minmax(0,1fr)] gap-x-4 py-4 sm:grid-cols-[6rem_minmax(0,1fr)]">
          <SkeletonBar className="aspect-4/3 w-full" />
          <div className="flex flex-col gap-2">
            <SkeletonBar className="h-5 w-1/2" />
            <SkeletonBar className="h-4 w-2/3" />
            <SkeletonBar className="h-4 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  )
}
