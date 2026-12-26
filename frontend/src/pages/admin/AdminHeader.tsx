import { CircleUserRound, Menu, Store, X } from 'lucide-react'
import { Link } from 'react-router'
import { buttonClass } from '../../components/buttonClass'
import { Logo } from '../../components/Logo'
import { UserMenu } from '../../components/UserMenu'
import { useAuth } from '../../hooks/useAuth'

const MENU_LINKS = [{ to: '/admin/profile', label: 'My profile', icon: CircleUserRound }]

interface Props {
  menuId: string
  menuOpen: boolean
  onToggleMenu: () => void
}

export function AdminHeader({ menuId, menuOpen, onToggleMenu }: Props) {
  const { user, logout } = useAuth()
  const MenuIcon = menuOpen ? X : Menu
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-surface px-4 sm:px-6">
      <button
        type="button"
        aria-label="Admin menu"
        title="Admin menu"
        aria-expanded={menuOpen}
        aria-controls={menuId}
        onClick={onToggleMenu}
        className="-ml-2 cursor-pointer rounded-control p-2 text-ink-muted transition-colors duration-150 hover:bg-canvas hover:text-ink lg:hidden"
      >
        <MenuIcon aria-hidden="true" className="size-5" />
      </button>
      <Logo to="/admin" />
      <span className="max-sm:hidden rounded-control bg-primary-soft px-2 py-1 text-xs font-medium text-primary">Admin</span>
      <Link to="/" className={`${buttonClass('secondary')} ml-auto max-sm:px-3`}>
        <Store aria-hidden="true" className="size-4" />
        <span className="max-sm:sr-only">View Storefront</span>
      </Link>
      {user && <UserMenu user={user} onLogout={logout} links={MENU_LINKS} />}
    </header>
  )
}
