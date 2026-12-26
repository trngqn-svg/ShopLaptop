import { ClipboardList, Laptop, LayoutDashboard, MessageSquare, Shapes, Sparkles, Tag, TicketPercent, Users } from 'lucide-react'
import { useEffect } from 'react'
import { NavLink } from 'react-router'

const GROUPS = [
  {
    title: 'Overview',
    links: [
      { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/admin/ai-insights', label: 'AI Insights', icon: Sparkles },
    ],
  },
  {
    title: 'Catalog',
    links: [
      { to: '/admin/products', label: 'Products', icon: Laptop },
      { to: '/admin/brands', label: 'Brands', icon: Tag },
      { to: '/admin/categories', label: 'Categories', icon: Shapes },
    ],
  },
  {
    title: 'Store Management',
    links: [
      { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
      { to: '/admin/customers', label: 'Customers', icon: Users },
      { to: '/admin/promotions', label: 'Promotions', icon: TicketPercent },
      { to: '/admin/reviews', label: 'Reviews', icon: MessageSquare },
    ],
  },
]

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `relative flex items-center gap-3 overflow-hidden rounded-control px-3 py-2 text-sm font-medium transition-colors duration-150 before:absolute before:inset-y-0 before:left-0 before:w-0.75 before:transition-colors before:duration-150 active:bg-border motion-reduce:transition-none ${isActive ? 'bg-primary-soft text-primary before:bg-primary' : 'text-ink-muted hover:bg-canvas hover:text-ink'}`

interface Props {
  id: string
  open: boolean // used below lg only, where the sidebar is a panel over the page
  onClose: () => void
}

export function AdminSidebar({ id, open, onClose }: Props) {
  useEffect(() => {
    if (!open) return
    const onKeyDown = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open, onClose])

  return (
    <>
      {open && <div aria-hidden="true" onClick={onClose} className="fixed inset-0 top-16 z-20 bg-ink/40 transition-opacity duration-200 starting:opacity-0 lg:hidden" />}
      <nav
        id={id}
        aria-label="Admin"
        className={`fixed top-16 bottom-0 left-0 z-20 w-60 shrink-0 flex-col gap-6 overflow-y-auto border-r border-border bg-surface p-4 transition-transform duration-200 max-lg:starting:-translate-x-full motion-reduce:transition-none lg:sticky lg:flex lg:h-[calc(100dvh-(--spacing(16)))] ${open ? 'flex' : 'hidden'}`}
      >
        {GROUPS.map((group) => (
          <div key={group.title}>
            <h2 className="mb-2 px-3 text-xs font-semibold tracking-wide text-ink-muted uppercase">{group.title}</h2>
            <ul className="flex flex-col gap-1">
              {group.links.map(({ to, label, icon: Icon }) => (
                <li key={to}>
                  <NavLink to={to} onClick={onClose} className={linkClass}>
                    <Icon aria-hidden="true" className="size-4" />
                    {label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </>
  )
}
