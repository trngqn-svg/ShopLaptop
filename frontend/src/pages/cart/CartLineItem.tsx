import { Info, TriangleAlert } from 'lucide-react'
import { Link } from 'react-router'
import { PriceTag } from '../../components/PriceTag'
import { ProductImage } from '../../components/ProductImage'
import { QuantityInput } from '../../components/QuantityInput'
import { StockBadge } from '../../components/StockBadge'
import { MAX_QUANTITY, type CartLine } from '../../context/cartContext'
import { formatPrice, formatStorage } from '../../lib/format'
import { cartQuantityCell, cartRemoveCell, cartRow, cartTotalCell } from './cartLayout'
import { RemoveButton } from './RemoveButton'

interface Props {
  line: CartLine
  problem: string | null
  leaving: boolean
  onQuantity: (quantity: number) => void
  onRemove: () => void
}

export function CartLineItem({ line, problem, leaving, onQuantity, onRemove }: Props) {
  const url = `/products/${line.slug}`
  const max = Math.min(Math.max(line.stock, 1), MAX_QUANTITY)
  const specs = [line.cpu, line.ramGb && `${line.ramGb} GB RAM`, line.storageGb && `${formatStorage(line.storageGb)} SSD`].filter(Boolean)
  const { addedPrice = line.price } = line

  return (
    <li
      inert={leaving}
      className={`grid transition-[grid-template-rows,opacity] duration-200 starting:opacity-0 motion-reduce:transition-none ${leaving ? 'grid-rows-[0fr] opacity-0' : 'grid-rows-[1fr]'}`}
    >
      <div className={`min-h-0 ${leaving ? 'overflow-hidden' : ''}`}>
        <div className={`${cartRow} py-5`}>
          {/* The name below links to the same page, so keyboard and screen reader users get one link, not two. */}
          <Link to={url} tabIndex={-1} aria-hidden="true" className="self-start">
            <ProductImage src={line.thumbnailUrl} alt="" className="aspect-4/3 w-full rounded-control" />
          </Link>
          <div className="flex min-w-0 flex-col items-start gap-1">
            <Link to={url} className="rounded-control font-semibold break-words transition-colors duration-150 hover:text-primary">
              {line.name}
            </Link>
            {specs.length > 0 && <p className="text-sm text-ink-muted">{specs.join(' · ')}</p>}
            <PriceTag value={line.price} regular={line.regularPrice} size="sm" />
            {!problem && <StockBadge stock={line.stock} />}
            {problem && (
              <p className="flex items-start gap-1.5 text-sm font-medium text-danger">
                <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {problem}
              </p>
            )}
            {addedPrice !== line.price && (
              <p className="flex items-start gap-1.5 text-sm text-warning">
                <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                Price {line.price > addedPrice ? 'went up' : 'dropped'} from {formatPrice(addedPrice)} to {formatPrice(line.price)} since you added it.
              </p>
            )}
          </div>
          <div className={cartQuantityCell}>
            <QuantityInput id={`qty-${line.productId}`} label={`Quantity of ${line.name}`} hideLabel value={line.quantity} max={max} disabled={line.stock === 0} onChange={onQuantity} />
            {/* Always one line high, so the row keeps its height when the limit is reached. */}
            <p role="status" className="mt-1 min-h-4 text-xs text-ink-muted">
              {!problem && line.quantity >= max && (max === MAX_QUANTITY ? `Max ${max} per order` : `Max ${max} in stock`)}
            </p>
          </div>
          <div className={`${cartTotalCell} py-1.5 text-right`}>
            <span className="sr-only">Total </span>
            <PriceTag value={line.price * line.quantity} />
          </div>
          <div className={cartRemoveCell}>
            <RemoveButton productName={line.name} onClick={onRemove} />
          </div>
        </div>
      </div>
    </li>
  )
}
