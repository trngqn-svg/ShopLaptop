import { formatPrice } from '../lib/format'

const sizes = { sm: 'text-base', md: 'text-lg', lg: 'text-3xl' }

interface Props {
  value: number
  size?: keyof typeof sizes
}

// Every price in the app goes through this component.
export function PriceTag({ value, size = 'md' }: Props) {
  return <span className={`font-semibold tabular-nums text-ink ${sizes[size]}`}>{formatPrice(value)}</span>
}
