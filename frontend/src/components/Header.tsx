import { Link, NavLink } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { HeaderSearch } from './HeaderSearch'

const navClass = ({ isActive }: { isActive: boolean }) =>
  `text-sm font-medium ${isActive ? 'text-primary' : 'text-ink-muted hover:text-ink'}`

export function Header() {
  const { user, status, logout } = useAuth()
  const { itemCount } = useCart()

  return (
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
        <Link to="/" className="text-xl font-bold tracking-tight">
          Lap<span className="text-primary">topia</span>
        </Link>
        <HeaderSearch />
        <nav aria-label="Main" className="ml-auto flex items-center gap-5">
          <NavLink to="/" end className={navClass}>
            Laptops
          </NavLink>
          <NavLink to="/cart" className={navClass}>
            Cart
            {itemCount > 0 && (
              <span className="ml-1.5 rounded-full bg-primary px-2 py-0.5 text-xs text-white" aria-label={`${itemCount} items`}>
                {itemCount}
              </span>
            )}
          </NavLink>
          {status === 'ready' &&
            (user ? (
              <>
                <NavLink to="/orders" className={navClass}>
                  My orders
                </NavLink>
                {user.roles.includes('Admin') && (
                  <NavLink to="/admin" className={navClass}>
                    Admin
                  </NavLink>
                )}
                <span className="hidden text-sm text-ink-muted lg:inline">Hi, {user.fullName}</span>
                <button type="button" onClick={logout} className="text-sm font-medium text-ink-muted hover:text-ink">
                  Log out
                </button>
              </>
            ) : (
              <NavLink to="/login" className={navClass}>
                Log in
              </NavLink>
            ))}
        </nav>
      </div>
    </header>
  )
}
