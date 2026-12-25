import { Heart, Laptop, LogOut, Package, Settings, ShoppingCart, User } from 'lucide-react'
import { Link, NavLink } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import { useCart } from '../hooks/useCart'
import { HeaderSearch } from './HeaderSearch'

// The underline is an ::after bar that grows from the left on hover and stays on the current page.
// From sm up, items cancel the header's py-4 so they fill its height and the bar sits on its bottom edge.
const itemClass =
  'relative inline-flex cursor-pointer items-center gap-2 py-2 sm:-my-4 sm:py-6 text-sm font-medium transition-colors after:absolute after:inset-x-0 after:bottom-0 sm:after:-bottom-0.5 after:h-0.5 after:origin-left after:rounded-full after:bg-primary after:transition-transform after:duration-200 motion-reduce:after:transition-none'
const idleClass = 'text-ink-muted after:scale-x-0 hover:text-primary hover:after:scale-x-100'
const navClass = ({ isActive }: { isActive: boolean }) => `${itemClass} ${isActive ? 'text-primary' : idleClass}`
// Phones and tablets show icons only; the label stays readable for screen readers.
const labelClass = 'max-lg:sr-only'

export function Header() {
  const { user, status, logout } = useAuth()
  const { itemCount } = useCart()

  return (
    <header className="sticky top-0 z-20 border-b border-border bg-surface">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
        <Link to="/" className="text-xl font-bold tracking-tight">
          Lap<span className="text-primary">topia</span>
        </Link>
        <HeaderSearch />
        <nav aria-label="Main" className="ml-auto flex flex-wrap items-center gap-5 sm:gap-6">
          <NavLink to="/" end className={navClass}>
            <Laptop aria-hidden="true" className="size-5" />
            <span className={labelClass}>Laptops</span>
          </NavLink>
          <NavLink to="/cart" className={navClass}>
            <span className="relative">
              <ShoppingCart aria-hidden="true" className="size-5" />
              {itemCount > 0 && (
                <span aria-hidden="true" className="absolute -top-2 -right-2 min-w-4 rounded-full bg-primary px-1 text-center text-xs leading-4 text-white">
                  {itemCount > 99 ? '99+' : itemCount}
                </span>
              )}
            </span>
            <span className={labelClass}>Cart</span>
            {itemCount > 0 && <span className="sr-only">{itemCount} items</span>}
          </NavLink>
          {status === 'ready' &&
            (user ? (
              <>
                <NavLink to="/favorites" className={navClass}>
                  <Heart aria-hidden="true" className="size-5" />
                  <span className={labelClass}>Favorites</span>
                </NavLink>
                <NavLink to="/orders" className={navClass}>
                  <Package aria-hidden="true" className="size-5" />
                  <span className={labelClass}>My orders</span>
                </NavLink>
                {user.roles.includes('Admin') && (
                  <NavLink to="/admin" className={navClass}>
                    <Settings aria-hidden="true" className="size-5" />
                    <span className={labelClass}>Admin</span>
                  </NavLink>
                )}
                <span className="hidden text-sm text-ink-muted xl:inline">Hi, {user.fullName}</span>
                <button type="button" onClick={logout} className={`${itemClass} ${idleClass}`}>
                  <LogOut aria-hidden="true" className="size-5" />
                  <span className={labelClass}>Log out</span>
                </button>
              </>
            ) : (
              <NavLink to="/login" className={navClass}>
                <User aria-hidden="true" className="size-5" />
                Log in
              </NavLink>
            ))}
        </nav>
      </div>
    </header>
  )
}
