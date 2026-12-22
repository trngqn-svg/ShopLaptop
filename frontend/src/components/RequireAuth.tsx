import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import type { Role } from '../types/auth'
import { EmptyState } from './EmptyState'
import { LoadingState } from './LoadingState'

interface Props {
  children: ReactNode
  role?: Role
}

// Sends guests to /login and brings them back here afterwards. With `role`, other users see a refusal.
// The API checks roles too; this only keeps people out of pages that would fail.
export function RequireAuth({ children, role }: Props) {
  const { user, status } = useAuth()
  const location = useLocation()
  if (status === 'restoring') return <LoadingState />
  if (!user) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />
  if (role && !user.roles.includes(role)) return <EmptyState title="You do not have access to this page" />
  return children
}
