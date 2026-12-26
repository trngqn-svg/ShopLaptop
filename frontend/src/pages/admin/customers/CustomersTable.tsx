import { ChevronRight } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import { Avatar } from '../../../components/Avatar'
import { PriceTag } from '../../../components/PriceTag'
import { formatDate } from '../../../lib/format'
import type { CustomerSummaryDto } from '../../../types/customers'
import { DataTable, type Column } from '../DataTable'
import { rowActionClass } from '../rowActionClass'
import { TableSkeleton } from '../TableSkeleton'

const COLUMNS: Column[] = [
  { label: 'Customer' },
  { label: 'Phone' },
  { label: 'Joined' },
  { label: 'Orders', align: 'right' },
  { label: 'Total Spent', align: 'right' },
  { label: 'Last Order' },
  { label: 'Actions', align: 'right' },
]

export function CustomersTable({ customers, busy }: { customers?: CustomerSummaryDto[]; busy?: boolean }) {
  const { search } = useLocation()
  if (!customers) return <TableSkeleton columns={COLUMNS} wide />
  return (
    <DataTable columns={COLUMNS} wide busy={busy}>
      {customers.map((c) => {
        const link = { to: `/admin/customers/${c.id}`, state: { listSearch: search } }
        return (
          <tr key={c.id}>
            <td>
              <div className="flex items-center gap-3">
                <Avatar name={c.fullName} src={null} />
                <div className="max-w-56 min-w-0">
                  <Link {...link} title={c.fullName} className="block truncate rounded-control font-medium transition-colors duration-150 hover:text-primary">{c.fullName}</Link>
                  <p className="truncate text-xs text-ink-muted" title={c.email}>{c.email}</p>
                </div>
              </div>
            </td>
            <td className="whitespace-nowrap tabular-nums">{c.phoneNumber ?? <span className="text-ink-muted">Not set</span>}</td>
            <td className="whitespace-nowrap text-ink-muted">{c.createdAt ? <time dateTime={c.createdAt}>{formatDate(c.createdAt)}</time> : 'Unknown'}</td>
            <td className="text-right tabular-nums">{c.orderCount}</td>
            <td className="text-right whitespace-nowrap"><PriceTag value={c.totalSpent} size="sm" /></td>
            <td className="whitespace-nowrap text-ink-muted">{c.lastOrderAt ? <time dateTime={c.lastOrderAt}>{formatDate(c.lastOrderAt)}</time> : 'Never'}</td>
            <td className="text-right whitespace-nowrap">
              <Link {...link} aria-label={`View details of ${c.fullName}`} className={rowActionClass}>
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
