import { useState } from 'react'
import { Link } from 'react-router'
import { Button } from '../../components/Button'
import { QuantityInput } from '../../components/QuantityInput'
import { MAX_LINES, MAX_QUANTITY } from '../../context/cartContext'
import { useCart } from '../../hooks/useCart'
import type { ProductSummaryDto } from '../../types/catalog'

export function AddToCart({ product }: { product: ProductSummaryDto }) {
  const { add } = useCart()
  const [quantity, setQuantity] = useState(1)
  const [result, setResult] = useState<'added' | 'full' | null>(null)

  if (product.stock === 0) return <p className="text-sm text-ink-muted">This laptop is out of stock right now.</p>

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-4">
        <QuantityInput id="add-quantity" label="Quantity" value={quantity} max={Math.min(product.stock, MAX_QUANTITY)} onChange={setQuantity} />
        <Button onClick={() => setResult(add(product, quantity) ? 'added' : 'full')}>Add to cart</Button>
      </div>
      <p role="status" className="text-sm">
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
