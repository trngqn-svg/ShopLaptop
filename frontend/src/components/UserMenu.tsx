import { ChevronDown, CircleUserRound, Heart, LogOut, Package, type LucideIcon } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { NavLink } from 'react-router'
import type { UserDto } from '../types/auth'
import { Avatar } from './Avatar'

interface Props {
  user: UserDto
  onLogout: () => void
  links?: { to: string; label: string; icon: LucideIcon }[]
}

const SHOP_LINKS = [
  { to: '/profile', label: 'My profile', icon: CircleUserRound },
  { to: '/orders', label: 'My orders', icon: Package },
  { to: '/favorites', label: 'Favorites', icon: Heart },
]

const itemClass = 'flex w-full cursor-pointer items-center gap-3 rounded-control px-3 py-2 text-sm font-medium transition-colors duration-150'
const idleClass = 'text-ink-muted hover:bg-canvas hover:text-ink'

export function UserMenu({ user, onLogout, links = SHOP_LINKS }: Props) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const buttonRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    // Closes when the click or the keyboard focus goes anywhere else.
    const onOutside = (e: Event) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', onOutside)
    document.addEventListener('focusin', onOutside)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onOutside)
      document.removeEventListener('focusin', onOutside)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls="user-menu"
        onClick={() => setOpen(!open)}
        className="-my-1 flex cursor-pointer items-center gap-2 rounded-full p-1 text-sm font-medium transition-colors duration-150 hover:bg-canvas aria-expanded:bg-canvas lg:pr-3"
      >
        <Avatar name={user.fullName} src={user.avatar} />
        <span className="sr-only">Account menu, </span>
        <span className="max-w-32 truncate max-lg:sr-only">{user.fullName}</span>
        <ChevronDown aria-hidden="true" className={`size-4 text-ink-muted transition-transform duration-150 motion-reduce:transition-none max-lg:hidden ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div id="user-menu" className="absolute top-full right-0 mt-2 w-60 rounded-card border border-border bg-surface p-2 shadow-card-hover transition duration-150 starting:-translate-y-1 starting:opacity-0 motion-reduce:transition-none">
          <div className="mb-2 border-b border-border px-3 pt-1 pb-3 text-sm">
            <p className="truncate font-semibold">{user.fullName}</p>
            <p className="truncate text-ink-muted">{user.email}</p>
          </div>
          <ul>
            {links.map(({ to, label, icon: Icon }) => (
              <li key={to}>
                <NavLink to={to} onClick={() => setOpen(false)} className={({ isActive }) => `${itemClass} ${isActive ? 'bg-primary-soft text-primary' : idleClass}`}>
                  <Icon aria-hidden="true" className="size-4" />
                  {label}
                </NavLink>
              </li>
            ))}
            <li className="mt-2 border-t border-border pt-2">
              <button type="button" onClick={onLogout} className={`${itemClass} ${idleClass}`}>
                <LogOut aria-hidden="true" className="size-4" />
                Log out
              </button>
            </li>
          </ul>
        </div>
      )}
    </div>
  )
}
