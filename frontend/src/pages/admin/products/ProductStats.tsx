import { CircleCheck, Laptop, PackageX, TriangleAlert } from 'lucide-react'
import { LOW_STOCK } from '../../../lib/stock'

interface Props {
  counts?: { total: number; active: number; lowStock: number; outOfStock: number } // undefined while unknown
}

// Counts over the whole catalogue, hidden products included, whatever filter is on.
export function ProductStats({ counts }: Props) {
  const stats = [
    { label: 'Total Products', value: counts?.total, icon: Laptop, tone: 'bg-primary-soft text-primary' },
    { label: 'Active Products', value: counts?.active, icon: CircleCheck, tone: 'bg-success-soft text-success' },
    { label: 'Low Stock', hint: `1–${LOW_STOCK} left`, value: counts?.lowStock, icon: TriangleAlert, tone: 'bg-warning-soft text-warning' },
    { label: 'Out of Stock', value: counts?.outOfStock, icon: PackageX, tone: 'bg-danger-soft text-danger' },
  ]
  return (
    <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {stats.map(({ label, hint, value, icon: Icon, tone }) => (
        <div key={label} className="flex items-center gap-3 rounded-card border border-border bg-surface p-3 sm:px-4">
          <span className={`rounded-control p-2 max-sm:hidden ${tone}`}>
            <Icon aria-hidden="true" className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col-reverse">
            <dt className="text-xs text-ink-muted">{label}{hint && <span className="max-sm:hidden"> ({hint})</span>}</dt>
            <dd className="text-xl font-bold tabular-nums">{value ?? '–'}</dd>
          </div>
        </div>
      ))}
    </dl>
  )
}
