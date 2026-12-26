import type { ReactNode } from 'react'
import { Outlet } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import { AdminBar } from './AdminBar'
import { ChatWidget } from './chat/ChatWidget'
import { Footer } from './Footer'
import { Header } from './Header'

// The storefront page frame: header, main container, footer and chat. Pages render inside <Outlet />, or pass children.
// Admin pages have their own frame, AdminLayout.
export function Layout({ children = <Outlet /> }: { children?: ReactNode }) {
  const { user, isAdmin, status } = useAuth()
  return (
    <div className="flex min-h-screen flex-col">
      {isAdmin && <AdminBar />}
      <Header />
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">{children}</main>
      <Footer />
      {/* A new chat per user, so nobody sees the previous user's conversation after a logout. Waits until it is known who that is. */}
      {status === 'ready' && <ChatWidget key={user?.id ?? 'guest'} />}
    </div>
  )
}
