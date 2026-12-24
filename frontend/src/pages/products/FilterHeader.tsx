import { ChevronDown, SlidersHorizontal } from 'lucide-react'
import type { Ref } from 'react'

interface Props {
  hasFilters: boolean
  onClear: () => void
  // Below lg the title is a button that folds the panel body (element id `bodyId`).
  open: boolean
  onToggle: () => void
  bodyId: string
  toggleRef: Ref<HTMLButtonElement>
}

// Title and "Clear all". Always in view: on wide screens only the part below it scrolls, on small ones it sticks under the site header.
export function FilterHeader({ hasFilters, onClear, open, onToggle, bodyId, toggleRef }: Props) {
  return (
    <div
      className={`sticky top-28 z-10 flex shrink-0 items-center justify-between gap-2 rounded-t-card border-border bg-surface p-5 sm:top-16 lg:static lg:border-b ${open ? 'border-b' : 'max-lg:rounded-b-card'}`}
    >
      <h2 className="font-semibold max-lg:flex-1">
        <button
          ref={toggleRef}
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={bodyId}
          className="-my-2 flex w-full cursor-pointer items-center gap-2 py-2 lg:hidden"
        >
          <SlidersHorizontal aria-hidden="true" className="size-5" />
          Filters
          <ChevronDown aria-hidden="true" className={`size-5 text-ink-muted transition-transform ${open ? 'rotate-180' : ''}`} />
        </button>
        <span className="hidden items-center gap-2 lg:flex">
          <SlidersHorizontal aria-hidden="true" className="size-5" />
          Filters
        </span>
      </h2>
      {hasFilters && (
        <button type="button" onClick={onClear} className="cursor-pointer text-sm font-medium hover:text-primary">
          Clear all
        </button>
      )}
    </div>
  )
}
