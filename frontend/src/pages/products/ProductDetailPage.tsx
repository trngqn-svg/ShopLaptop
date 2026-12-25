import { Link, useParams } from 'react-router'
import { AddToCart } from '../../components/AddToCart'
import { buttonClass } from '../../components/buttonClass'
import { EmptyState } from '../../components/EmptyState'
import { ErrorState } from '../../components/ErrorState'
import { FavoriteButton } from '../../components/FavoriteButton'
import { LoadingState } from '../../components/LoadingState'
import { PriceTag } from '../../components/PriceTag'
import { SaleBadge } from '../../components/SaleBadge'
import { StarRating } from '../../components/StarRating'
import { StockBadge } from '../../components/StockBadge'
import { useProduct } from '../../hooks/useProducts'
import { ApiError } from '../../api/client'
import { ReviewSection } from './reviews/ReviewSection'
import { ProductGallery } from './ProductGallery'
import { SpecTable } from './SpecTable'

export function ProductDetailPage() {
  const { slug = '' } = useParams()
  const product = useProduct(slug)

  if (product.isPending) return <LoadingState label="Loading laptop…" />
  if (product.isError) {
    if (product.error instanceof ApiError && product.error.status === 404)
      return (
        <EmptyState
          title="This laptop is not available"
          message="It may have been removed from the shop."
          action={<Link to="/" className={buttonClass('secondary')}>Back to all laptops</Link>}
        />
      )
    return <ErrorState title="We couldn’t load this laptop" message={product.error.message} onRetry={() => product.refetch()} retrying={product.isFetching} />
  }

  const p = product.data
  return (
    <article className="flex flex-col gap-8">
      <nav aria-label="Breadcrumb" className="text-sm text-ink-muted">
        <Link to="/" className="hover:text-ink">Laptops</Link> / <span aria-current="page">{p.name}</span>
      </nav>
      <div className="grid gap-8 lg:grid-cols-2">
        <ProductGallery name={p.name} imageUrls={p.imageUrls} />
        <div className="flex flex-col gap-4">
          <p className="text-sm font-medium uppercase tracking-wide text-ink-muted">{p.brand.name}</p>
          <div className="flex items-start justify-between gap-4">
            <h1 className="text-3xl font-bold leading-tight">{p.name}</h1>
            <FavoriteButton key={p.id} product={p} />
          </div>
          {p.averageRating !== null && (
            <a href="#reviews" className="flex w-fit items-center gap-2 text-sm text-primary hover:underline">
              <StarRating value={p.averageRating} /> {p.averageRating} ({p.reviewCount} {p.reviewCount === 1 ? 'review' : 'reviews'})
            </a>
          )}
          <div className="flex items-center gap-4">
            <PriceTag value={p.finalPrice} regular={p.price} size="lg" />
            <SaleBadge percent={p.discountPercent} />
            <StockBadge stock={p.stock} />
          </div>
          <AddToCart key={p.id} product={p} />
          {p.description && <p className="whitespace-pre-line text-ink-muted">{p.description}</p>}
          <div className="rounded-card bg-surface p-5 shadow-card">
            <SpecTable product={p} />
          </div>
        </div>
      </div>
      <ReviewSection key={p.id} productId={p.id} />
    </article>
  )
}
