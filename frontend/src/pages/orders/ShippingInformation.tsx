import { MapPin } from 'lucide-react'
import type { OrderDto } from '../../types/orders'

export function ShippingInformation({ order }: { order: OrderDto }) {
  const rows = [
    ['Recipient', order.shippingName],
    ['Phone', order.shippingPhone],
    ['Email', order.customerEmail],
    ['Address', order.shippingAddress],
  ]
  return (
    <section aria-labelledby="shipping-heading" className="rounded-card bg-surface p-6 shadow-card">
      <h2 id="shipping-heading" className="mb-4 flex items-center gap-2 text-lg font-semibold">
        <MapPin aria-hidden="true" className="size-5 text-primary" />
        Shipping information
      </h2>
      <dl className="grid gap-x-6 gap-y-4 text-sm sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="min-w-0">
            <dt className="text-ink-muted">{label}</dt>
            <dd className="font-medium break-words">{value}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}
