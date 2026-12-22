import { Outlet } from 'react-router'
import { Header } from './Header'

const YEAR = new Date().getFullYear()

// The one page frame: header, main container and footer. Pages render inside <Outlet />.
export function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <footer className="border-t border-border bg-surface">
        <p className="mx-auto max-w-7xl px-4 py-6 text-sm text-ink-muted sm:px-6">
          © {YEAR} ShopLaptop · Cash on delivery
        </p>
      </footer>
    </div>
  )
}
