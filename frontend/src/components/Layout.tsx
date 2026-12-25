import { Outlet } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import { ChatWidget } from './chat/ChatWidget'
import { Footer } from './Footer'
import { Header } from './Header'

// The one page frame: header, main container, footer and the chat. Pages render inside <Outlet />.
export function Layout() {
  const { user } = useAuth()
  return (
    <div className="flex min-h-screen flex-col">
      <Header />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
      <Footer />
      {/* A new chat per user, so nobody sees the previous user's conversation after a logout. */}
      <ChatWidget key={user?.id ?? 'guest'} />
    </div>
  )
}
