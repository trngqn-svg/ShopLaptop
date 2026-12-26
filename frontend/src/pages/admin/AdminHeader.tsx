import { CircleUserRound, Store } from 'lucide-react'
import { Link } from 'react-router'
import { buttonClass } from '../../components/buttonClass'
import { Logo } from '../../components/Logo'
import { UserMenu } from '../../components/UserMenu'
import { useAuth } from '../../hooks/useAuth'

const MENU_LINKS = [{ to: '/admin/profile', label: 'My profile', icon: CircleUserRound }]

export function AdminHeader() {
  const { user, logout } = useAuth()
  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-border bg-surface px-4 sm:px-6">
      <Logo to="/admin" />
      <span className="rounded-control bg-primary-soft px-2 py-1 text-xs font-medium text-primary">Admin</span>
      <Link to="/" className={`${buttonClass('secondary')} ml-auto max-sm:px-3`}>
        <Store aria-hidden="true" className="size-4" />
        <span className="max-sm:sr-only">View Storefront</span>
      </Link>
      {user && <UserMenu user={user} onLogout={logout} links={MENU_LINKS} />}
    </header>
  )
}
