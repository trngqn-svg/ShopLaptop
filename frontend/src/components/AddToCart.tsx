import { useState } from 'react'
import { ShoppingCart } from 'lucide-react'
import { Link } from 'react-router'
import { MAX_LINES, MAX_QUANTITY } from '../context/cartContext'
import { useCart } from '../hooks/useCart'
import type { ProductSummaryDto } from '../types/catalog'
import { Button } from './Button'
import { QuantityInput } from './QuantityInput'

interface Props {
  product: ProductSummaryDto
  compact?: boolean // product cards: one unit per click, no quantity input
}

export function AddToCart({ product, compact = false }: Props) {
  const { add } = useCart()
  const [quantity, setQuantity] = useState(1)
  const [result, setResult] = useState<'added' | 'full' | null>(null)
  const soldOut = product.stock === 0

  if (soldOut && !compact) return <p className="text-sm text-ink-muted">This laptop is out of stock right now.</p>

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-4">
        {!compact && (
          <QuantityInput id="add-quantity" label="Quantity" value={quantity} max={Math.min(product.stock, MAX_QUANTITY)} onChange={setQuantity} />
        )}
        <Button disabled={soldOut} className={compact ? 'w-full' : ''} onClick={() => setResult(add(product, quantity) ? 'added' : 'full')}>
          <ShoppingCart aria-hidden="true" className="size-4" />
          Add to cart{compact && <span className="sr-only">: {product.name}</span>}
        </Button>
      </div>
      <p role="status" className={`text-sm ${compact ? 'empty:hidden' : ''}`}>
        {result === 'added' && (
          <span className="text-success">
            Added to your cart. <Link to="/cart" className="font-medium text-primary underline">View cart</Link>
          </span>
        )}
        {result === 'full' && <span className="text-danger">Your cart already has {MAX_LINES} different laptops, the most one order can hold.</span>}
      </p>
    </div>
  )
}
