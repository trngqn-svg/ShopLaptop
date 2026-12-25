import { Banknote, ShieldCheck } from 'lucide-react'
import { SummaryCard } from '../../components/SummaryCard'
import type { CartLine } from '../../context/cartContext'
import { CheckoutLink } from './CheckoutLink'

interface Props {
  lines: CartLine[]
  total: number // what the order would cost now, sales included
  blocked: boolean
}

export function OrderSummary({ lines, total, blocked }: Props) {
  const regularTotal = lines.reduce((sum, l) => sum + (l.regularPrice ?? l.price) * l.quantity, 0)

  return (
    // Sticks below the header; it ends with the grid row, so it never reaches the footer.
    <aside aria-label="Order summary" className="h-fit lg:sticky lg:top-24">
      <SummaryCard subtotal={regularTotal} discount={regularTotal - total} total={total} totalLabel="Estimated total">
        {blocked && <p className="text-sm font-medium text-danger">Fix the items marked in your cart to continue.</p>}
        <CheckoutLink label="Proceed to checkout" blocked={blocked} />
        <ul className="flex flex-col gap-2 text-xs text-ink-muted">
          <li className="flex gap-2">
            <Banknote aria-hidden="true" className="size-4 shrink-0" />
            Cash on delivery: you pay when your order arrives.
          </li>
          <li className="flex gap-2">
            <ShieldCheck aria-hidden="true" className="size-4 shrink-0" />
            We confirm prices and stock when you place the order.
          </li>
        </ul>
      </SummaryCard>
    </aside>
  )
}
