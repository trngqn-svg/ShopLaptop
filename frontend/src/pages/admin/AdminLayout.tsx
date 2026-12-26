import { useCallback, useState } from 'react'
import { Outlet } from 'react-router'
import { AdminHeader } from './AdminHeader'
import { AdminSidebar } from './AdminSidebar'

const SIDEBAR_ID = 'admin-sidebar'

// The admin page frame, separate from the storefront Layout.
export function AdminLayout() {
  const [menuOpen, setMenuOpen] = useState(false)
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  return (
    <div className="flex min-h-screen flex-col">
      <AdminHeader menuId={SIDEBAR_ID} menuOpen={menuOpen} onToggleMenu={() => setMenuOpen(!menuOpen)} />
      <div className="flex flex-1">
        <AdminSidebar id={SIDEBAR_ID} open={menuOpen} onClose={closeMenu} />
        <main className="mx-auto w-full max-w-7xl min-w-0 flex-1 px-4 py-8 sm:px-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
