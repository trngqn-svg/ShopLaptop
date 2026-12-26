import { ClipboardList, Laptop, MessageSquare, Shapes, Tag } from 'lucide-react'
import { NavLink, Outlet } from 'react-router'
import { AdminHeader } from './AdminHeader'

const LINKS = [
  { to: '/admin/products', label: 'Products', icon: Laptop },
  { to: '/admin/brands', label: 'Brands', icon: Tag },
  { to: '/admin/categories', label: 'Categories', icon: Shapes },
  { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
  { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
]

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-1 rounded-control py-2 text-xs font-medium max-sm:flex-1 max-sm:flex-col sm:gap-3 sm:px-3 sm:text-sm transition duration-150 active:scale-98 motion-reduce:transition-none ${isActive ? 'bg-primary-soft text-primary' : 'text-ink-muted hover:bg-canvas hover:text-ink'}`

// The admin page frame, separate from the storefront Layout. Below lg the sidebar becomes a row under the header.
export function AdminLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <AdminHeader />
      <div className="flex flex-1 flex-col lg:flex-row">
        <nav
          aria-label="Admin"
          className="flex gap-1 border-b border-border bg-surface px-2 py-2 sm:px-6 lg:sticky lg:top-16 lg:h-[calc(100dvh-(--spacing(16)))] lg:w-60 lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:border-r lg:border-b-0 lg:p-4"
        >
          {LINKS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={linkClass}>
              <Icon aria-hidden="true" className="size-4" />
              {label}
            </NavLink>
          ))}
        </nav>
        <main className="mx-auto w-full max-w-7xl min-w-0 flex-1 px-4 py-8 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
