import { Star } from 'lucide-react'

interface Props {
  value: number
  className?: string
}

// Five stars filled to the nearest whole star; the exact value is read out and usually printed next to it.
export function StarRating({ value, className = 'size-4' }: Props) {
  return (
    <span role="img" aria-label={`${value} out of 5 stars`} className="inline-flex">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} aria-hidden="true" className={`${className} ${star <= Math.round(value) ? 'fill-star text-star' : 'text-border'}`} />
      ))}
    </span>
  )
}
