import { EllipsisVertical, type LucideIcon } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import { Link } from 'react-router'

interface Action {
  label: string
  icon: LucideIcon
  danger?: boolean
  disabled?: boolean
  to?: string // a link; otherwise onClick
  onClick?: () => void
}

const itemClass = 'flex w-full cursor-pointer items-center gap-3 rounded-control px-3 py-2 text-left text-sm font-medium transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-50'

// The "⋮" menu of a table row. A native popover: it lies above the scrolling table, and closes on Escape or a click outside.
export function ActionMenu({ label, actions }: { label: string; actions: Action[] }) {
  const id = useId()
  const button = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)

  // Under the button, or above it when there is no room below.
  const place = () => {
    const at = button.current!.getBoundingClientRect()
    const { clientWidth, clientHeight } = document.documentElement
    const style = menu.current!.style
    const above = at.bottom > clientHeight * 0.7
    style.right = `${clientWidth - at.right}px`
    style.top = above ? 'auto' : `${at.bottom + 4}px`
    style.bottom = above ? `${clientHeight - at.top + 4}px` : 'auto'
  }

  // It does not move with the page, so it closes when anything scrolls.
  useEffect(() => {
    const close = () => menu.current?.hidePopover()
    window.addEventListener('scroll', close, { capture: true, passive: true })
    return () => window.removeEventListener('scroll', close, { capture: true })
  }, [])

  return (
    <>
      <button
        ref={button}
        type="button"
        popoverTarget={id}
        aria-label={label}
        title="More actions"
        className="inline-flex cursor-pointer rounded-control p-2 text-ink-muted transition-colors duration-150 hover:bg-border hover:text-ink"
      >
        <EllipsisVertical aria-hidden="true" className="size-4.5" />
      </button>
      <div
        ref={menu}
        id={id}
        popover="auto"
        onBeforeToggle={(e) => e.newState === 'open' && place()}
        className="fixed inset-auto w-48 rounded-card border border-border bg-surface p-1 text-ink shadow-card-hover"
      >
        <ul>
          {actions.map(({ label: text, icon: Icon, danger, disabled, to, onClick }) => {
            const className = `${itemClass} ${danger ? 'text-danger hover:bg-danger-soft' : 'text-ink-muted hover:bg-canvas hover:text-ink'}`
            const content = <><Icon aria-hidden="true" className="size-4" />{text}</>
            return (
              <li key={text}>
                {to ? (
                  <Link to={to} className={className}>{content}</Link>
                ) : (
                  <button type="button" disabled={disabled} onClick={() => { menu.current?.hidePopover(); onClick?.() }} className={className}>{content}</button>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </>
  )
}
