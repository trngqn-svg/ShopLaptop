import type { ProductSummaryDto } from '../types/catalog'

// Why a suggested laptop stands out, from its real data only. Null when nothing does.
export function recommendReason(product: ProductSummaryDto, all: ProductSummaryDto[], isBasic: boolean): string | null {
  const others = all.filter((p) => p.id !== product.id)
  const beats = (value: (p: ProductSummaryDto) => number) => others.length > 0 && others.every((p) => value(product) > value(p))
  const reasons = [
    // The assistant sends its best suggestion first; a basic answer has no opinion.
    !isBasic && others.length > 0 && all[0].id === product.id && 'Top pick',
    beats((p) => -p.finalPrice) && 'Lowest price here',
    !!product.discountPercent && `${product.discountPercent}% off now`,
    product.averageRating !== null && product.averageRating >= 4.5 && `Rated ${product.averageRating} of 5 by buyers`,
    beats((p) => p.ramGb) && 'Most memory here',
    beats((p) => p.storageGb) && 'Most storage here',
  ].filter((reason) => reason !== false)
  return reasons.slice(0, 2).join(' · ') || null
}
