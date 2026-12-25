import { useState } from 'react'
import { ShoppingCart } from 'lucide-react'
import { MAX_QUANTITY } from '../context/cartContext'
import { useAddToCart } from '../hooks/useAddToCart'
import { useCart } from '../hooks/useCart'
import type { ProductSummaryDto } from '../types/catalog'
import { Button } from './Button'
import { QuantityInput } from './QuantityInput'
import { ViewCartLink } from './ViewCartLink'

interface Props {
  product: ProductSummaryDto
}

// Product page: choose a quantity and add it, also when some units are in the cart already.
export function AddToCart({ product }: Props) {
  const { lines } = useCart()
  const { addToCart, isAdding, isAdded } = useAddToCart(product.id)
  const [chosen, setChosen] = useState(1)

  const inCart = lines.find((l) => l.productId === product.id)?.quantity ?? 0
  const left = Math.min(product.stock, MAX_QUANTITY) - inCart
  const quantity = Math.min(chosen, left)

  const status = () => {
    if (product.stock === 0) return 'This laptop is out of stock right now.'
    if (inCart === 0) return null
    if (left > 0) return `${inCart} in your cart`
    return product.stock > MAX_QUANTITY
      ? `You have ${inCart} in your cart, the most one order can hold.`
      : `You have all available units in your cart (${inCart}).`
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-4">
        {left > 0 && (
          <>
            <QuantityInput id="add-quantity" label="Quantity" value={quantity} max={left} onChange={setChosen} />
            {/* Wide enough for every label, so the button keeps its size. */}
            <Button
              variant={inCart > 0 ? 'secondary' : 'primary'}
              loading={isAdding}
              className="min-w-36"
              onClick={() => addToCart(quantity, () => setChosen(1))}
            >
              {!isAdding && <ShoppingCart aria-hidden="true" className="size-4" />}
              {isAdding ? 'Adding...' : inCart > 0 ? 'Add more' : 'Add to cart'}
            </Button>
          </>
        )}
        {inCart > 0 && <ViewCartLink productName={product.name} takeFocus={left <= 0 && (isAdding || isAdded)} />}
      </div>
      {/* Below the buttons and always one line high, so nothing moves when the text appears. */}
      <p className={`min-h-5 text-sm ${inCart > 0 && product.stock > 0 ? 'text-success' : 'text-ink-muted'}`}>{status()}</p>
    </div>
  )
}
