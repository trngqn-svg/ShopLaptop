import { CircleCheck, Laptop, PackageX, TriangleAlert } from 'lucide-react'
import { LOW_STOCK } from '../../../lib/stock'
import { StatCards } from '../StatCards'

interface Props {
  counts?: { total: number; active: number; lowStock: number; outOfStock: number } // undefined while unknown
}

// Counts over the whole catalogue, hidden products included, whatever filter is on.
export function ProductStats({ counts }: Props) {
  return (
    <StatCards
      stats={[
        { label: 'Total Products', value: counts?.total, icon: Laptop, tone: 'bg-primary-soft text-primary' },
        { label: 'Active Products', value: counts?.active, icon: CircleCheck, tone: 'bg-success-soft text-success' },
        { label: 'Low Stock', hint: `1–${LOW_STOCK} left`, value: counts?.lowStock, icon: TriangleAlert, tone: 'bg-warning-soft text-warning' },
        { label: 'Out of Stock', value: counts?.outOfStock, icon: PackageX, tone: 'bg-danger-soft text-danger' },
      ]}
    />
  )
}
