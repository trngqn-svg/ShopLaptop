import { ShoppingCart } from 'lucide-react'
import { useAddToCart } from '../hooks/useAddToCart'
import { useCart } from '../hooks/useCart'
import type { ProductSummaryDto } from '../types/catalog'
import { Button } from './Button'
import { ViewCartLink } from './ViewCartLink'

interface Props {
  product: ProductSummaryDto
  onAdded?: () => void
}

// Product card: adds one unit, then links to the cart. The quantity is changed on the product page or in the cart.
export function CardAddToCart({ product, onAdded }: Props) {
  const { lines } = useCart()
  const { addToCart, isAdding, isAdded } = useAddToCart(product.id)

  if (lines.some((l) => l.productId === product.id))
    return <ViewCartLink productName={product.name} takeFocus={isAdding || isAdded} className="w-full" />

  return (
    <Button disabled={product.stock === 0} loading={isAdding} className="w-full" onClick={() => addToCart(1, onAdded)}>
      {!isAdding && <ShoppingCart aria-hidden="true" className="size-4" />}
      {isAdding ? 'Adding...' : 'Add to cart'}
      <span className="sr-only">: {product.name}</span>
    </Button>
  )
}
