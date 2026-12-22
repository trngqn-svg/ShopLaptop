import { Outlet } from 'react-router'
import { Footer } from './Footer'
import { Header } from './Header'

// The one page frame: header, main container and footer. Pages render inside <Outlet />.
export function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <Footer />
    </div>
  )
}
