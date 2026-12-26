import { ChevronLeft, ChevronRight, Ellipsis } from 'lucide-react'
import { pageItems } from '../lib/pageItems'
import { Button } from './Button'

interface Props {
  page: number
  pageSize: number
  totalCount: number
  onChange: (page: number) => void
  scrollToTop?: boolean // off when the list is only one part of its page
}

const cellClass = 'inline-flex h-8 min-w-8 items-center justify-center rounded-control px-1 text-sm font-medium sm:h-9 sm:min-w-9'

export function Pagination({ page, pageSize, totalCount, onChange, scrollToTop = true }: Props) {
  const pages = Math.max(1, Math.ceil(totalCount / pageSize))
  if (pages === 1) return null

  // The bar sits below the list, so start the new page from its top.
  const go = (next: number) => {
    onChange(next)
    if (scrollToTop) window.scrollTo({ top: 0 })
  }

  return (
    <nav aria-label="Pagination" className="flex items-center justify-center gap-1 sm:gap-2">
      <Button variant="secondary" className="max-sm:h-8 max-sm:px-1.5" aria-label="Previous page" disabled={page <= 1} onClick={() => go(page - 1)}>
        <ChevronLeft aria-hidden="true" className="size-4" />
        <span className="max-sm:hidden">Previous</span>
      </Button>
      <ul className="flex flex-wrap items-center justify-center gap-1">
        {pageItems(page, pages).map((item) => (
          <li key={item}>
            {typeof item === 'number' ? (
              <button
                type="button"
                aria-label={`Page ${item}`}
                aria-current={item === page ? 'page' : undefined}
                onClick={() => go(item)}
                className={`${cellClass} cursor-pointer transition-colors ${item === page ? 'bg-primary text-white' : 'hover:bg-primary-soft hover:text-primary'}`}
              >
                {item}
              </button>
            ) : (
              <span className={`${cellClass} text-ink-muted`}>
                <Ellipsis aria-hidden="true" className="size-4" />
              </span>
            )}
          </li>
        ))}
      </ul>
      <Button variant="secondary" className="max-sm:h-8 max-sm:px-1.5" aria-label="Next page" disabled={page >= pages} onClick={() => go(page + 1)}>
        <span className="max-sm:hidden">Next</span>
        <ChevronRight aria-hidden="true" className="size-4" />
      </Button>
    </nav>
  )
}
