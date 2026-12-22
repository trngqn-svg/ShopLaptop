import { Link, NavLink } from 'react-router'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-medium ${isActive ? 'text-primary' : 'text-ink-muted hover:text-ink'}`

export function Header() {
  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-4 py-4 sm:px-6">
        <Link to="/" className="text-xl font-bold tracking-tight">
          Shop<span className="text-primary">Laptop</span>
        </Link>
        <nav aria-label="Main" className="flex items-center gap-6">
          <NavLink to="/" end className={navClass}>
            Laptops
          </NavLink>
        </nav>
      </div>
    </header>
  )
}
