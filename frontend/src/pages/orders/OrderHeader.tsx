import { ArrowLeft } from 'lucide-react'
import { Link, useNavigate } from 'react-router'
import { OrderStatusBadge } from '../../components/OrderStatusBadge'
import { formatDate } from '../../lib/format'
import type { OrderDto } from '../../types/orders'

interface Props {
  order: OrderDto
  listUrl: string
  cameFromList: boolean
}

export function OrderHeader({ order, listUrl, cameFromList }: Props) {
  const navigate = useNavigate()
  return (
    <div className="flex flex-col items-start gap-4">
      <Link
        to={listUrl}
        onClick={(e) => {
          // A real "back" keeps the list's filter, page and scroll position. New-tab clicks stay normal links.
          if (!cameFromList || e.ctrlKey || e.metaKey || e.shiftKey) return
          e.preventDefault()
          navigate(-1)
        }}
        className="group inline-flex items-center gap-2 rounded-control text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft aria-hidden="true" className="size-4 transition-transform duration-150 group-hover:-translate-x-0.5 motion-reduce:transition-none" />
        Back to orders
      </Link>
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold">Order #{order.id}</h1>
          <OrderStatusBadge status={order.status} />
        </div>
        <p className="text-sm text-ink-muted">Placed <time dateTime={order.createdAt}>{formatDate(order.createdAt)}</time></p>
      </div>
    </div>
  )
}
