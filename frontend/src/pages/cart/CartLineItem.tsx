import { Link } from 'react-router'
import { PriceTag } from '../../components/PriceTag'
import { ProductImage } from '../../components/ProductImage'
import { QuantityInput } from '../../components/QuantityInput'
import { MAX_QUANTITY, type CartLine } from '../../context/cartContext'

interface Props {
  line: CartLine
  onQuantity: (quantity: number) => void
  onRemove: () => void
}

export function CartLineItem({ line, onQuantity, onRemove }: Props) {
  return (
    <li className="flex gap-4 py-4">
      <ProductImage src={line.thumbnailUrl} alt={line.name} className="aspect-4/3 w-28 shrink-0 rounded-control" />
      <div className="flex flex-1 flex-wrap items-center justify-between gap-4">
        <div>
          <Link to={`/products/${line.slug}`} className="font-semibold hover:text-primary">
            {line.name}
          </Link>
          <p className="text-sm text-ink-muted">
            <PriceTag value={line.price} size="sm" /> each
          </p>
        </div>
        <div className="flex items-center gap-4">
          <QuantityInput id={`qty-${line.productId}`} label={`Quantity of ${line.name}`} hideLabel value={line.quantity} max={Math.min(Math.max(line.stock, 1), MAX_QUANTITY)} onChange={onQuantity} />
          <PriceTag value={line.price * line.quantity} />
          <button type="button" onClick={onRemove} className="text-sm text-danger hover:underline">
            Remove<span className="sr-only"> {line.name}</span>
          </button>
        </div>
      </div>
    </li>
  )
}
