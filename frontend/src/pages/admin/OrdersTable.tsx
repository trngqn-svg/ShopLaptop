import { Link } from 'react-router'
import { OrderStatusBadge } from '../../components/OrderStatusBadge'
import { PriceTag } from '../../components/PriceTag'
import { formatDate } from '../../lib/format'
import type { OrderSummaryDto } from '../../types/orders'
import { FROM_ORDER_LIST } from '../orders/orderNavigation'
import { DataTable, type Column } from './DataTable'
import { TableSkeleton } from './TableSkeleton'

const COLUMNS: Column[] = [{ label: 'Order' }, { label: 'Customer' }, { label: 'Placed' }, { label: 'Items' }, { label: 'Status' }, { label: 'Total', align: 'right' }]

interface Props {
  orders?: OrderSummaryDto[] // undefined while loading
  busy?: boolean
}

export function OrdersTable({ orders, busy }: Props) {
  if (!orders) return <TableSkeleton columns={COLUMNS} />
  return (
    <DataTable columns={COLUMNS} busy={busy}>
      {orders.map((o) => (
        <tr key={o.id}>
          <td><Link to={`/admin/orders/${o.id}`} state={FROM_ORDER_LIST} className="font-medium text-primary hover:underline">#{o.id}</Link></td>
          <td>{o.customerEmail}</td>
          <td className="text-ink-muted">{formatDate(o.createdAt)}</td>
          <td className="tabular-nums">{o.itemCount}</td>
          <td><OrderStatusBadge status={o.status} /></td>
          <td className="text-right"><PriceTag value={o.total} size="sm" /></td>
        </tr>
      ))}
    </DataTable>
  )
}
