import { cartQuantityCell, cartRow, cartTotalCell } from './cartLayout'

const Bar = ({ className }: { className: string }) => <div className={`rounded-control bg-border ${className}`} />

// Same grid and row count as the real page, so nothing jumps when the products arrive.
export function CartSkeleton({ rows }: { rows: number }) {
  return (
    <div role="status" className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <span className="sr-only">Loading your cart…</span>
      <div className="@container h-fit animate-pulse rounded-card bg-surface px-4 py-6 shadow-card motion-reduce:animate-none sm:px-6">
        <Bar className="h-8 w-48" />
        <div className="mt-4 divide-y divide-border @2xl:mt-11">
          {Array.from({ length: rows }, (_, i) => (
            <div key={i} className={`${cartRow} py-5`}>
              <Bar className="aspect-4/3 w-full" />
              <div className="flex flex-col gap-2 pb-7">
                <Bar className="h-5 w-3/4" />
                <Bar className="h-4 w-full" />
                <Bar className="h-5 w-24" />
              </div>
              <Bar className={`${cartQuantityCell} h-10 w-30`} />
              <Bar className={`${cartTotalCell} h-6 w-28`} />
            </div>
          ))}
        </div>
      </div>
      <div className="flex h-96 animate-pulse flex-col gap-4 rounded-card bg-surface p-6 shadow-card motion-reduce:animate-none">
        <Bar className="h-6 w-36" />
        <Bar className="h-4 w-full" />
        <Bar className="h-4 w-full" />
        <Bar className="mt-4 h-8 w-full" />
        <Bar className="h-9 w-full" />
      </div>
    </div>
  )
}
