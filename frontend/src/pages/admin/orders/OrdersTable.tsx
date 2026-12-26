import { ChevronRight } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { OrderStatusBadge } from '../../../components/OrderStatusBadge'
import { PriceTag } from '../../../components/PriceTag'
import { formatDate } from '../../../lib/format'
import type { OrderSummaryDto } from '../../../types/orders'
import { DataTable, type Column } from '../DataTable'
import { rowActionClass } from '../rowActionClass'
import { TableSkeleton } from '../TableSkeleton'

const COLUMNS: Column[] = [
  { label: 'Order ID' },
  { label: 'Customer' },
  { label: 'Placed At' },
  { label: 'Items', align: 'right' },
  { label: 'Status' },
  { label: 'Total', align: 'right' },
  { label: 'Actions', align: 'right' },
]

// Read-only on purpose: an order's status changes on its own page, where the admin sees what is in it.
export function OrdersTable({ orders }: { orders?: OrderSummaryDto[] }) {
  const { search } = useLocation()
  if (!orders) return <TableSkeleton columns={COLUMNS} wide />
  return (
    <DataTable columns={COLUMNS} wide>
      {orders.map((o) => {
        const link = { to: `/admin/orders/${o.id}`, state: { listSearch: search } }
        return (
          <tr key={o.id}>
            <td><Link {...link} className="rounded-control font-medium transition-colors duration-150 hover:text-primary">#{o.id}</Link></td>
            <td className="max-w-56 truncate" title={o.customerEmail}>{o.customerEmail}</td>
            <td className="whitespace-nowrap text-ink-muted"><time dateTime={o.createdAt}>{formatDate(o.createdAt)}</time></td>
            <td className="text-right tabular-nums">{o.itemCount}</td>
            <td><OrderStatusBadge status={o.status} /></td>
            <td className="text-right whitespace-nowrap"><PriceTag value={o.total} size="sm" /></td>
            <td className="text-right whitespace-nowrap">
              <Link {...link} aria-label={`View details of order #${o.id}`} className={rowActionClass}>
                View Details
                <ChevronRight aria-hidden="true" className="size-4" />
              </Link>
            </td>
          </tr>
        )
      })}
    </DataTable>
  )
}
