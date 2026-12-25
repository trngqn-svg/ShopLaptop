import { useLayoutEffect, useRef, useState } from 'react'
import { Check, ShoppingCart } from 'lucide-react'
import { Link } from 'react-router'
import { MAX_QUANTITY } from '../context/cartContext'
import { useAddToCart } from '../hooks/useAddToCart'
import { useCart } from '../hooks/useCart'
import type { ProductSummaryDto } from '../types/catalog'
import { Button } from './Button'
import { buttonClass } from './buttonClass'
import { QuantityInput } from './QuantityInput'

interface Props {
  product: ProductSummaryDto
  // Product cards: one unit, no quantity input, and a link to the cart for as long as the product is in it.
  compact?: boolean
}

export function AddToCart({ product, compact = false }: Props) {
  const { lines } = useCart()
  const { addToCart, isAdding, isAdded } = useAddToCart(product.id)
  const [quantity, setQuantity] = useState(1)
  const linkRef = useRef<HTMLAnchorElement>(null)
  const soldOut = product.stock === 0
  const showLink = compact && lines.some((l) => l.productId === product.id)
  const Icon = isAdded ? Check : ShoppingCart

  // The link replaces the button that was just pressed, so keyboard focus moves to it instead of getting lost.
  const justAdded = showLink && (isAdding || isAdded)
  useLayoutEffect(() => {
    if (justAdded && document.activeElement === document.body) linkRef.current?.focus({ preventScroll: true })
  }, [justAdded])

  if (showLink)
    return (
      <Link ref={linkRef} to="/cart" className={`${buttonClass('success')} w-full`}>
        <Check aria-hidden="true" className="size-4" />
        View cart<span className="sr-only">: {product.name} is in your cart</span>
      </Link>
    )

  if (soldOut && !compact) return <p className="text-sm text-ink-muted">This laptop is out of stock right now.</p>

  return (
    <div className="flex flex-wrap items-center gap-4">
      {!compact && (
        <QuantityInput id="add-quantity" label="Quantity" value={quantity} max={Math.min(product.stock, MAX_QUANTITY)} onChange={setQuantity} />
      )}
      {/* Wide enough for the longest label, so the button keeps its size in every state. */}
      <Button
        variant={isAdded ? 'success' : 'primary'}
        disabled={soldOut}
        loading={isAdding}
        className={compact ? 'w-full' : 'min-w-40'}
        onClick={() => addToCart(quantity)}
      >
        {!isAdding && <Icon aria-hidden="true" className="size-4" />}
        {isAdding ? 'Adding...' : isAdded ? 'Added to cart' : 'Add to cart'}
        {compact && <span className="sr-only">: {product.name}</span>}
      </Button>
    </div>
  )
}
