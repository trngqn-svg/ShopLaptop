import { useEffect, useRef } from 'react'
import { Link } from 'react-router'

interface Props {
  label: string
  tabs: { label: string; search: string; selected: boolean; count?: number }[] // count: rows waiting for someone, shown when above 0
}

// Quick filters of a list. Each tab is a link that sets the page's query string.
export function FilterTabs({ label, tabs }: Props) {
  const barRef = useRef<HTMLElement>(null)
  const selected = tabs.findIndex((t) => t.selected)

  // On phones the bar scrolls sideways; keep the selected tab in view.
  useEffect(() => {
    const bar = barRef.current
    const tab = bar?.querySelector<HTMLElement>('[aria-current]')
    if (bar && tab) bar.scrollLeft = tab.offsetLeft - (bar.clientWidth - tab.offsetWidth) / 2
  }, [selected])

  return (
    <nav ref={barRef} aria-label={label} className="relative overflow-x-auto border-b border-border [scrollbar-width:none]">
      <ul className="flex w-max gap-1">
        {tabs.map((t) => (
          <li key={t.label}>
            <Link
              to={{ search: t.search }}
              aria-current={t.selected ? 'page' : undefined}
              className="block border-b-2 border-transparent px-4 py-3 text-sm font-medium text-ink-muted transition-colors duration-150 -outline-offset-2 hover:text-ink active:bg-canvas aria-[current]:border-primary aria-[current]:text-primary"
            >
              {t.label}
              {!!t.count && <span className="ml-2 rounded-full bg-warning-soft px-2 py-0.5 text-xs font-semibold text-warning tabular-nums">{t.count}</span>}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
