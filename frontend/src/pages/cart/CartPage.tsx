import { Link } from 'react-router'
import { buttonClass } from '../../components/buttonClass'
import { EmptyState } from '../../components/EmptyState'
import { PriceTag } from '../../components/PriceTag'
import { useFreshCart } from '../../hooks/useFreshCart'
import { CartLineItem } from './CartLineItem'

export function CartPage() {
  const { lines, subtotal, setQuantity, remove } = useFreshCart()

  if (lines.length === 0)
    return (
      <EmptyState
        title="Your cart is empty"
        message="Browse the shop and add a laptop to get started."
        action={<Link to="/" className={buttonClass('secondary')}>Browse laptops</Link>}
      />
    )

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <section aria-labelledby="cart-heading" className="rounded-card bg-surface px-6 shadow-card">
        <h1 id="cart-heading" className="pt-6 text-2xl font-bold">
          Your cart
        </h1>
        <ul className="divide-y divide-border">
          {lines.map((line) => (
            <CartLineItem key={line.productId} line={line} onQuantity={(q) => setQuantity(line.productId, q)} onRemove={() => remove(line.productId)} />
          ))}
        </ul>
      </section>
      <aside aria-label="Cart summary" className="flex h-fit flex-col gap-4 rounded-card bg-surface p-6 shadow-card">
        <div className="flex items-center justify-between">
          <span className="text-ink-muted">Subtotal</span>
          <PriceTag value={subtotal} />
        </div>
        <p className="text-xs text-ink-muted">Final prices and stock are confirmed when you place the order. Payment is cash on delivery.</p>
        <Link to="/checkout" className={buttonClass('primary')}>
          Go to checkout
        </Link>
      </aside>
    </div>
  )
}
