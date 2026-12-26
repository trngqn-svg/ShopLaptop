import { Sparkles } from 'lucide-react'
import { Link } from 'react-router'
import { formatStorage } from '../../lib/format'
import type { ProductSummaryDto } from '../../types/catalog'
import { buttonClass } from '../buttonClass'
import { CardAddToCart } from '../CardAddToCart'
import { PriceTag } from '../PriceTag'
import { ProductImage } from '../ProductImage'
import { SaleBadge } from '../SaleBadge'
import { StockBadge } from '../StockBadge'

interface Props {
  product: ProductSummaryDto
  reason: string | null
  onChoose: () => void // the visitor opened the product or added it to the cart
}

// The small product card of the chat. ProductCard is made for the catalogue grid and too tall here.
export function ChatProductCard({ product, reason, onChoose }: Props) {
  const specs = [product.cpu, product.gpu, `${product.ramGb} GB RAM`, formatStorage(product.storageGb)].filter(Boolean).join(' · ')
  return (
    <article className="flex flex-col gap-3 rounded-card border border-border bg-surface p-3 transition-shadow hover:shadow-card-hover">
      <div className="flex gap-3">
        <ProductImage src={product.thumbnailUrl} alt="" thumbnail className="size-20 shrink-0 rounded-control" />
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold leading-snug">{product.name}</h3>
          <p className="mt-1 text-xs text-ink-muted">{specs}</p>
        </div>
      </div>
      {reason && (
        <p className="flex items-start gap-1.5 text-xs font-medium text-primary">
          <Sparkles aria-hidden="true" className="size-3.5 shrink-0" />
          <span><span className="sr-only">Why: </span>{reason}</span>
        </p>
      )}
      <div className="flex flex-wrap items-end justify-between gap-2">
        <span className="flex items-end gap-2">
          <PriceTag value={product.finalPrice} regular={product.price} size="sm" />
          <SaleBadge percent={product.discountPercent} />
        </span>
        <StockBadge stock={product.stock} />
      </div>
      <div className="grid grid-cols-2 gap-2 *:px-2!">
        <Link
          to={`/products/${product.slug}`}
          onClick={onChoose}
          onAuxClick={(e) => e.button === 1 && onChoose()} // middle click opens a new tab
          className={buttonClass('outline')}
        >
          View product<span className="sr-only">: {product.name}</span>
        </Link>
        <CardAddToCart product={product} onAdded={onChoose} />
      </div>
    </article>
  )
}
