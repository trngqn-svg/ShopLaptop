import { StarRating } from '../../../components/StarRating'
import type { ReviewListDto } from '../../../types/reviews'

interface Props {
  data: ReviewListDto
  selected: number[]
  onSelect: (ratings: number[]) => void
}

// The average and one row per star. Each row is also a filter.
export function RatingSummary({ data, selected, onSelect }: Props) {
  const toggle = (stars: number) => onSelect(selected.includes(stars) ? selected.filter((s) => s !== stars) : [...selected, stars])

  return (
    <div className="flex h-fit flex-col gap-4 rounded-card bg-surface p-6 shadow-card">
      <div className="flex items-center gap-3">
        <span className="text-3xl font-bold tabular-nums">{data.averageRating}</span>
        <div>
          <StarRating value={data.averageRating ?? 0} />
          <p className="text-sm text-ink-muted">{data.reviewCount} {data.reviewCount === 1 ? 'review' : 'reviews'}</p>
        </div>
      </div>
      <ul aria-label="Filter by rating" className="flex flex-col gap-1">
        {[5, 4, 3, 2, 1].map((stars) => {
          const count = data.ratingDistribution[stars] ?? 0
          return (
            <li key={stars}>
              <button
                type="button"
                aria-pressed={selected.includes(stars)}
                aria-label={`${stars} stars, ${count} reviews`}
                onClick={() => toggle(stars)}
                className="flex w-full cursor-pointer items-center gap-3 rounded-control px-2 py-1 text-sm hover:bg-canvas aria-pressed:bg-primary-soft aria-pressed:text-primary"
              >
                <span className="w-3 tabular-nums">{stars}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-border">
                  <span className="block h-full rounded-full bg-star" style={{ width: `${(count / data.reviewCount) * 100}%` }} />
                </span>
                <span className="w-8 text-right tabular-nums text-ink-muted">{count}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
