import { Link } from 'react-router'

export function Breadcrumb({ to, parent, current }: { to: string; parent: string; current: string }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-ink-muted">
      <Link to={to} className="rounded-control transition-colors duration-150 hover:text-ink">{parent}</Link> / <span aria-current="page">{current}</span>
    </nav>
  )
}
