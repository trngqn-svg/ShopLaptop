import { useState } from 'react'
import { Check, ShoppingCart } from 'lucide-react'
import { MAX_QUANTITY } from '../context/cartContext'
import { useAddToCart } from '../hooks/useAddToCart'
import type { ProductSummaryDto } from '../types/catalog'
import { Button } from './Button'
import { QuantityInput } from './QuantityInput'

interface Props {
  product: ProductSummaryDto
  compact?: boolean // product cards: one unit per click, no quantity input
}

export function AddToCart({ product, compact = false }: Props) {
  const { addToCart, isAdding, isAdded } = useAddToCart(product.id)
  const [quantity, setQuantity] = useState(1)
  const soldOut = product.stock === 0
  const Icon = isAdded ? Check : ShoppingCart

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
