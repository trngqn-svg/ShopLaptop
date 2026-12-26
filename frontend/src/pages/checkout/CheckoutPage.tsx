import { Link, Navigate } from 'react-router'
import { ErrorState } from '../../components/ErrorState'
import { PriceSummary } from '../../components/PriceSummary'
import { PriceTag } from '../../components/PriceTag'
import { useAuth } from '../../hooks/useAuth'
import { useFreshCart } from '../../hooks/useFreshCart'
import { formatPrice } from '../../lib/format'
import { PromotionCodeForm } from './PromotionCodeForm'
import { ShippingForm } from './ShippingForm'
import { useCheckout } from './useCheckout'

export function CheckoutPage() {
  const { user } = useAuth()
  const { lines } = useFreshCart()
  const checkout = useCheckout()

  // After a successful order the cart is cleared while navigation to the order page is still in flight.
  if (lines.length === 0 && !checkout.isPlacing && !checkout.isPlaced) return <Navigate to="/cart" replace />

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-bold">Checkout</h1>
      {checkout.shortProducts.length > 0 && (
        <ErrorState title="Not enough stock" message={`Lower the quantity or remove: ${checkout.shortProducts.join(', ')}.`} />
      )}
      {checkout.unavailableProducts.length > 0 && (
        <ErrorState title="Some laptops are no longer sold" message={`Remove them from your cart: ${checkout.unavailableProducts.join(', ')}.`} />
      )}
      {checkout.changedTotal !== undefined && (
        <ErrorState title="Prices have changed" message={`Your order now costs ${formatPrice(checkout.changedTotal)}. Check it, then place the order again.`} />
      )}
      {checkout.refusedCode && (
        <ErrorState title="The discount code was not accepted" message={`${checkout.refusedCode} Nothing was ordered, and the total below is without the discount.`} />
      )}
      {checkout.otherError && <ErrorState title="The order could not be placed" message={checkout.otherError} />}
      <div className="grid gap-8 lg:grid-cols-[1fr_22rem]">
        <ShippingForm defaultName={user?.fullName ?? ''} defaultPhone={user?.phoneNumber ?? ''} errors={checkout.shippingErrors} busy={checkout.isPlacing} waiting={checkout.promotion.isWaiting} onSubmit={checkout.placeOrder} />
        <aside aria-label="Order summary" className="flex h-fit flex-col gap-3 rounded-card bg-surface p-6 shadow-card">
          <h2 className="text-lg font-semibold">Your order</h2>
          <ul className="flex flex-col gap-2 text-sm">
            {lines.map((l) => (
              <li key={l.productId} className="flex justify-between gap-3">
                <span>{l.name} × {l.quantity}</span>
                <PriceTag value={l.price * l.quantity} size="sm" />
              </li>
            ))}
          </ul>
          <PromotionCodeForm promotion={checkout.promotion} disabled={checkout.isPlacing} />
          <PriceSummary subtotal={checkout.subtotal} discount={checkout.discount} promotionCode={checkout.promotion.applied?.code} total={checkout.total} totalLabel="Estimated total" />
          <Link to="/cart" className="text-sm font-medium text-primary">Edit cart</Link>
        </aside>
      </div>
    </div>
  )
}
