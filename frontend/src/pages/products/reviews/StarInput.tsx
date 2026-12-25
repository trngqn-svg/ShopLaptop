import { Star } from 'lucide-react'

interface Props {
  value: number // 0 = nothing chosen yet
  onChange: (value: number) => void
  error?: string
}

// Native radio buttons under the stars, so arrow keys and screen readers just work.
export function StarInput({ value, onChange, error }: Props) {
  return (
    <fieldset aria-describedby={error ? 'review-rating-error' : undefined}>
      <legend className="mb-1 text-sm font-medium">Your rating</legend>
      <div className="flex w-fit gap-1">
        {[1, 2, 3, 4, 5].map((stars) => (
          <label key={stars} className="cursor-pointer rounded-control has-focus-visible:outline-2 has-focus-visible:outline-primary">
            <input type="radio" name="review-rating" className="sr-only" checked={value === stars} onChange={() => onChange(stars)} />
            <Star aria-hidden="true" className={`size-7 ${stars <= value ? 'fill-star text-star' : 'text-ink-muted'}`} />
            <span className="sr-only">{stars} {stars === 1 ? 'star' : 'stars'}</span>
          </label>
        ))}
      </div>
      {error && <p id="review-rating-error" className="mt-1 text-sm text-danger">{error}</p>}
    </fieldset>
  )
}
