import { Link } from 'react-router'
import { formatStorage } from '../lib/format'
import type { ProductSummaryDto } from '../types/catalog'
import { CardAddToCart } from './CardAddToCart'
import { FavoriteButton } from './FavoriteButton'
import { PriceTag } from './PriceTag'
import { ProductImage } from './ProductImage'
import { SaleBadge } from './SaleBadge'
import { StarRating } from './StarRating'
import { StockBadge } from './StockBadge'

interface Props {
  product: ProductSummaryDto
  onChoose?: () => void // the visitor opened the product or added it to the cart
}

export function ProductCard({ product, onChoose }: Props) {
  const specs = [product.cpu, `${product.ramGb} GB RAM`, product.gpu, formatStorage(product.storageGb)].filter(Boolean)
  return (
    <article className="group relative flex w-full flex-col overflow-hidden rounded-card bg-surface shadow-card transition-shadow hover:shadow-card-hover">
      <ProductImage src={product.thumbnailUrl} alt={product.name} className="aspect-4/3 w-full" />
      <div className="absolute left-3 top-3">
        <SaleBadge percent={product.discountPercent} />
      </div>
      {/* Above the link that covers the card. */}
      <div className="absolute right-3 top-3 z-10">
        <FavoriteButton product={product} />
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <p className="text-sm text-ink-muted">{product.brand.name} · {product.category.name}</p>
        <h3 className="font-semibold leading-snug">
          {/* The link covers the whole card; the cart button below sits above it. */}
          <Link
            to={`/products/${product.slug}`}
            onClick={onChoose}
            onAuxClick={(e) => e.button === 1 && onChoose?.()} // middle click opens a new tab
            className="after:absolute after:inset-0 group-hover:text-primary"
          >
            {product.name}
          </Link>
        </h3>
        <ul aria-label="Specs" className="flex flex-wrap gap-1.5 text-sm text-ink-muted">
          {specs.map((spec) => <li key={spec} className="rounded-control bg-canvas px-2 py-0.5">{spec}</li>)}
        </ul>
        {product.averageRating !== null && (
          <p className="flex items-center gap-1.5 text-sm text-ink-muted">
            <StarRating value={product.averageRating} />
            <span>({product.reviewCount}<span className="sr-only"> reviews</span>)</span>
          </p>
        )}
        <div className="mt-auto flex items-end justify-between pt-2">
          <PriceTag value={product.finalPrice} regular={product.price} />
          <StockBadge stock={product.stock} />
        </div>
        <div className="relative">
          <CardAddToCart product={product} onAdded={onChoose} />
        </div>
      </div>
    </article>
  )
}
