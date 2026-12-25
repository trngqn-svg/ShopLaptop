import { PriceTag } from '../../components/PriceTag'
import { CheckoutLink } from './CheckoutLink'

interface Props {
  total: number
  blocked: boolean
}

// Phones only. Sticky, not fixed: it stays at the bottom of the screen but takes its own space at the end of the page,
// so it never covers the last product or the footer.
export function CheckoutBar({ total, blocked }: Props) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-between gap-4 border-t border-border bg-surface px-4 py-3 sm:-mx-6 sm:px-6 md:hidden">
      <div>
        <p className="text-xs text-ink-muted">Estimated total</p>
        <PriceTag value={total} />
      </div>
      <CheckoutLink label="Checkout" blocked={blocked} />
    </div>
  )
}
