import { Link } from 'react-router'
import { formatStorage } from '../lib/format'
import type { ProductSummaryDto } from '../types/catalog'
import { PriceTag } from './PriceTag'
import { ProductImage } from './ProductImage'
import { StockBadge } from './StockBadge'

interface Props {
  product: ProductSummaryDto
}

export function ProductCard({ product }: Props) {
  return (
    <article className="group relative flex w-full flex-col overflow-hidden rounded-card bg-surface shadow-card transition-shadow hover:shadow-card-hover">
      <ProductImage src={product.thumbnailUrl} alt={product.name} className="aspect-4/3 w-full" />
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-xs font-medium uppercase tracking-wide text-ink-muted">{product.brand.name}</p>
        <h3 className="font-semibold leading-snug">
          {/* The link covers the whole card, so the card is one keyboard stop. */}
          <Link to={`/products/${product.slug}`} className="after:absolute after:inset-0 group-hover:text-primary">
            {product.name}
          </Link>
        </h3>
        <p className="text-sm text-ink-muted">
          {product.cpu} · {product.ramGb} GB RAM · {formatStorage(product.storageGb)}
        </p>
        <div className="mt-auto flex items-end justify-between pt-2">
          <PriceTag value={product.price} />
          <StockBadge stock={product.stock} />
        </div>
      </div>
    </article>
  )
}
