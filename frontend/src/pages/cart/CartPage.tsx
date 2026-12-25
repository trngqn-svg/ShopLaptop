import { ArrowLeft, ShoppingCart } from 'lucide-react'
import { useRef } from 'react'
import { Link } from 'react-router'
import { buttonClass } from '../../components/buttonClass'
import { EmptyState } from '../../components/EmptyState'
import { ErrorState } from '../../components/ErrorState'
import { useFreshCart } from '../../hooks/useFreshCart'
import { cartRow } from './cartLayout'
import { CartLineItem } from './CartLineItem'
import { CartSkeleton } from './CartSkeleton'
import { CheckoutBar } from './CheckoutBar'
import { lineProblem } from './lineProblem'
import { OrderSummary } from './OrderSummary'
import { useRemoveFromCart } from './useRemoveFromCart'

export function CartPage() {
  const { lines, itemCount, subtotal, setQuantity, goneIds, isLoading, isError, isFetching, refresh } = useFreshCart()
  const headingRef = useRef<HTMLHeadingElement>(null)
  // The pressed button is gone with its row; without this, keyboard users would start again at the top of the page.
  const { leaving, removeLine } = useRemoveFromCart(() => headingRef.current?.focus({ preventScroll: true }))

  if (lines.length === 0)
    return (
      <EmptyState
        icon={ShoppingCart}
        title="Your cart is empty"
        message="Browse the shop and add a laptop to get started."
        action={<Link to="/" className={buttonClass('primary')}>Continue shopping</Link>}
      />
    )

  const backLink = (
    <Link to="/" className="group inline-flex items-center gap-2 self-start rounded-control text-sm font-medium text-primary hover:underline">
      <ArrowLeft aria-hidden="true" className="size-4 transition-transform duration-150 group-hover:-translate-x-0.5 motion-reduce:transition-none" />
      Continue shopping
    </Link>
  )
  if (isLoading)
    return (
      <div className="flex flex-col gap-4">
        {backLink}
        <CartSkeleton rows={lines.length} />
      </div>
    )

  const rows = lines.map((line) => ({ line, problem: lineProblem(line, goneIds.includes(line.productId)) }))
  const blocked = rows.some((r) => r.problem)

  return (
    <div className="flex flex-col gap-4">
      {backLink}
      {isError && (
        <ErrorState
          compact
          title="We couldn’t check the latest prices and stock"
          message="You are seeing the details saved when you last opened your cart."
          onRetry={refresh}
          retrying={isFetching}
        />
      )}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="cart-heading" className="@container h-fit min-w-0 rounded-card bg-surface px-4 shadow-card sm:px-6">
          <h1 id="cart-heading" ref={headingRef} tabIndex={-1} className="pt-6 text-2xl font-bold outline-none">
            Shopping cart <span className="text-base font-normal text-ink-muted">({itemCount} {itemCount === 1 ? 'item' : 'items'})</span>
          </h1>
          {/* Visual only: every value in a line has its own label for screen readers. */}
          <div aria-hidden="true" className={`${cartRow} hidden border-b border-border pt-4 pb-2 text-sm text-ink-muted @2xl:grid`}>
            <span className="col-span-2">Product</span>
            <span>Quantity</span>
            <span className="text-right">Total</span>
          </div>
          <ul className="divide-y divide-border">
            {rows.map(({ line, problem }) => (
              <CartLineItem
                key={line.productId}
                line={line}
                problem={problem}
                leaving={leaving.includes(line.productId)}
                onQuantity={(q) => setQuantity(line.productId, q)}
                onRemove={() => removeLine(line)}
              />
            ))}
          </ul>
        </section>
        <OrderSummary lines={lines} total={subtotal} blocked={blocked} />
      </div>
      <CheckoutBar total={subtotal} blocked={blocked} />
    </div>
  )
}
