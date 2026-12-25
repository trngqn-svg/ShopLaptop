import { formatPrice } from '../lib/format'

const sizes = { sm: 'text-base', md: 'text-lg', total: 'text-xl', lg: 'text-3xl' }

interface Props {
  value: number
  regular?: number // the price before a sale; shown crossed out when it is higher than value
  size?: keyof typeof sizes
}

// Every price in the app goes through this component.
export function PriceTag({ value, regular = value, size = 'md' }: Props) {
  if (regular > value)
    return (
      <span className="inline-flex flex-col tabular-nums">
        <s className="text-sm text-ink-muted">
          <span className="sr-only">Regular price </span>
          {formatPrice(regular)}
        </s>
        <span className={`font-semibold text-primary ${sizes[size]}`}>
          <span className="sr-only">Sale price </span>
          {formatPrice(value)}
        </span>
      </span>
    )
  return <span className={`font-semibold tabular-nums text-ink ${sizes[size]}`}>{formatPrice(value)}</span>
}
