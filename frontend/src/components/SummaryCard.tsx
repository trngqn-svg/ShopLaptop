import type { ComponentProps, ReactNode } from 'react'
import { PriceSummary } from './PriceSummary'

interface Props extends ComponentProps<typeof PriceSummary> {
  children?: ReactNode
}

// "Order summary" on the cart and order pages.
export function SummaryCard({ children, ...prices }: Props) {
  return (
    <section aria-labelledby="summary-heading" className="flex flex-col gap-4 rounded-card bg-surface p-6 shadow-card">
      <h2 id="summary-heading" className="text-lg font-semibold">Order summary</h2>
      <PriceSummary {...prices} />
      {children}
    </section>
  )
}
