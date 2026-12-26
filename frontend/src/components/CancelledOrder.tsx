import { CircleX } from 'lucide-react'
import { formatDate } from '../lib/format'
import type { OrderStatusChangeDto } from '../types/orders'

interface Props {
  history: OrderStatusChangeDto[]
  customer: string // how this page calls the buyer: "you" or "the customer"
  text: string
}

// Shown instead of the steps. Orders cancelled before times were recorded have no "by whom" line.
export function CancelledOrder({ history, customer, text }: Props) {
  const change = history.find((c) => c.status === 'Cancelled')
  return (
    <div className="flex items-start gap-3 text-sm">
      <CircleX aria-hidden="true" className="size-5 shrink-0 text-danger" />
      <div className="min-w-0">
        <p className="font-semibold text-danger">Cancelled</p>
        {change && (
          <p className="wrap-anywhere">
            By {change.byCustomer ? customer : 'the shop'}{change.changedBy && ` (${change.changedBy})`}, <time dateTime={change.changedAt}>{formatDate(change.changedAt)}</time>
          </p>
        )}
        <p className="text-ink-muted">{text}</p>
      </div>
    </div>
  )
}
