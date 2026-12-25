import { NavLink, Outlet } from 'react-router'

const tabs = [
  { to: '/admin/products', label: 'Products' },
  { to: '/admin/brands', label: 'Brands' },
  { to: '/admin/categories', label: 'Categories' },
  { to: '/admin/orders', label: 'Orders' },
  { to: '/admin/reviews', label: 'Reviews' },
]

const tabClass = ({ isActive }: { isActive: boolean }) =>
  `rounded-control px-3 py-2 text-sm font-medium ${isActive ? 'bg-primary-soft text-primary' : 'text-ink-muted hover:text-ink'}`

// Admin section frame inside the shared Layout: a tab bar, then the admin page.
export function AdminLayout() {
  return (
    <div className="flex flex-col gap-6">
      <nav aria-label="Admin" className="flex flex-wrap gap-2 border-b border-border pb-3">
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} className={tabClass}>
            {t.label}
          </NavLink>
        ))}
      </nav>
      <Outlet />
    </div>
  )
}
