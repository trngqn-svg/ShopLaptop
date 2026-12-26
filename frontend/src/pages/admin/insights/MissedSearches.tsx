import { formatDay, formatPrice, formatStorage } from '../../../lib/format'
import type { MissedSearchDto } from '../../../types/aiInsights'
import { SectionCard } from '../SectionCard'

function price({ minPrice, maxPrice }: MissedSearchDto) {
  if (minPrice !== null && maxPrice !== null) return `${formatPrice(minPrice)} – ${formatPrice(maxPrice)}`
  if (maxPrice !== null) return `Up to ${formatPrice(maxPrice)}`
  return minPrice !== null && `From ${formatPrice(minPrice)}`
}

const filtersOf = (s: MissedSearchDto) =>
  [
    ...s.brands,
    ...s.categories,
    s.cpu,
    ...s.gpus,
    ...s.ramGb.map((gb) => `${gb} GB RAM`),
    ...s.storageGb.map((gb) => `${formatStorage(gb)} storage`),
    price(s),
    s.onSale && 'On sale',
    s.hasText && 'Other words (not stored)',
  ].filter((f) => !!f)

export function MissedSearches({ searches }: { searches: MissedSearchDto[] }) {
  return (
    <SectionCard title="Latest Searches Without a Match">
      {searches.length === 0 ? (
        <p className="text-sm text-ink-muted">Every search found at least one laptop.</p>
      ) : (
        <ul className="-my-3 divide-y divide-border text-sm">
          {searches.map((s, i) => (
            <li key={i} className="flex items-start justify-between gap-4 py-3">
              <ul aria-label="Filters" className="flex min-w-0 flex-wrap gap-1.5">
                {filtersOf(s).map((filter, n) => <li key={n} className="rounded-control bg-canvas px-2 py-0.5 wrap-anywhere">{filter}</li>)}
              </ul>
              <time dateTime={s.date} className="shrink-0 text-xs leading-6 text-ink-muted">{formatDay(s.date)}</time>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}
