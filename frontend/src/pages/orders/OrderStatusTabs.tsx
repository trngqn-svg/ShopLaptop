import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { orderFilterSearch } from '../../hooks/useOrderFilters'
import { ORDER_STATUSES } from '../../lib/orderStatus'
import type { OrderStatus } from '../../types/orders'

const TABS = [{ status: undefined, label: 'All orders' }, ...ORDER_STATUSES.map((status) => ({ status, label: status }))]

export function OrderStatusTabs({ selected }: { selected: OrderStatus | undefined }) {
  const barRef = useRef<HTMLElement>(null)

  // On phones the bar scrolls sideways; keep the selected tab in view.
  useEffect(() => {
    const bar = barRef.current
    const tab = bar?.querySelector<HTMLElement>('[aria-current]')
    if (bar && tab) bar.scrollLeft = tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2
  }, [selected])

  return (
    <nav ref={barRef} aria-label="Order status" className="relative overflow-x-auto border-b border-border [scrollbar-width:none]">
      <ul className="flex w-max gap-1">
        {TABS.map(({ status, label }) => (
          <li key={label}>
            <Link
              to={{ search: orderFilterSearch(status) }}
              aria-current={status === selected ? 'page' : undefined}
              className="block border-b-2 border-transparent px-4 py-3 text-sm font-medium text-ink-muted transition-colors duration-150 -outline-offset-2 hover:text-ink active:bg-canvas aria-[current]:border-primary aria-[current]:text-primary"
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
