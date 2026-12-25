import { Check } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { buttonClass } from '../../components/buttonClass'
import { OrderStatusBadge } from '../../components/OrderStatusBadge'
import type { OrderDto } from '../../types/orders'

// Takes the place of the order page's header right after checkout.
export function OrderConfirmation({ order }: { order: OrderDto }) {
  const headingRef = useRef<HTMLHeadingElement>(null)
  // The checkout form is gone; start screen reader and keyboard users at the result.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
  }, [])

  return (
    <section aria-labelledby="placed-heading" className="flex flex-col items-center gap-3 rounded-card bg-surface px-6 py-10 text-center shadow-card">
      <span className="inline-flex size-16 items-center justify-center rounded-full bg-success-soft text-success transition duration-350 ease-out starting:scale-75 starting:opacity-0 motion-reduce:transition-none">
        <Check aria-hidden="true" className="size-8" />
      </span>
      <h1 id="placed-heading" ref={headingRef} tabIndex={-1} className="text-2xl font-bold outline-none">Order placed successfully!</h1>
      <p className="max-w-md text-ink-muted">Thank you for shopping with Laptopia. We’ve received your order, and you can follow its progress here at any time.</p>
      <p className="flex items-center gap-3 font-semibold">Order #{order.id} <OrderStatusBadge status={order.status} /></p>
      <div className="mt-3 flex flex-wrap justify-center gap-3 max-sm:w-full max-sm:flex-col">
        <Link to="/" className={buttonClass('primary')}>Continue shopping</Link>
        <Link to="/orders" className={buttonClass('outline')}>View my orders</Link>
      </div>
    </section>
  )
}
