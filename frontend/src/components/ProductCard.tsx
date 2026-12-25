import { Link } from 'react-router'
import { formatStorage } from '../lib/format'
import type { ProductSummaryDto } from '../types/catalog'
import { AddToCart } from './AddToCart'
import { PriceTag } from './PriceTag'
import { ProductImage } from './ProductImage'
import { SaleBadge } from './SaleBadge'
import { StockBadge } from './StockBadge'

interface Props {
  product: ProductSummaryDto
}

export function ProductCard({ product }: Props) {
  const specs = [product.cpu, `${product.ramGb} GB RAM`, product.gpu, formatStorage(product.storageGb)].filter(Boolean)
  return (
    <article className="group relative flex w-full flex-col overflow-hidden rounded-card bg-surface shadow-card transition-shadow hover:shadow-card-hover">
      <ProductImage src={product.thumbnailUrl} alt={product.name} className="aspect-4/3 w-full" />
      <div className="absolute left-3 top-3">
        <SaleBadge percent={product.discountPercent} />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-sm text-ink-muted">{product.brand.name} · {product.category.name}</p>
        <h3 className="font-semibold leading-snug">
          {/* The link covers the whole card; the cart button below sits above it. */}
          <Link to={`/products/${product.slug}`} className="after:absolute after:inset-0 group-hover:text-primary">
            {product.name}
          </Link>
        </h3>
        <ul aria-label="Specs" className="flex flex-wrap gap-1.5 text-sm text-ink-muted">
          {specs.map((spec) => <li key={spec} className="rounded-control bg-canvas px-2 py-0.5">{spec}</li>)}
        </ul>
        <div className="mt-auto flex items-end justify-between pt-2">
          <PriceTag value={product.finalPrice} regular={product.price} />
          <StockBadge stock={product.stock} />
        </div>
        <div className="relative">
          <AddToCart product={product} compact />
        </div>
      </div>
    </article>
  )
}
