import { useQueryClient } from '@tanstack/react-query'
import { useEffect, useState, type ReactNode } from 'react'
import * as authApi from '../api/auth'
import { onSessionChange, refreshSession } from '../api/client'
import type { UserDto } from '../types/auth'
import { AuthContext } from './authContext'

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [user, setUser] = useState<UserDto | null>(null)
  const [status, setStatus] = useState<'restoring' | 'ready'>('restoring')

  useEffect(() => {
    const unsubscribe = onSessionChange((auth) => setUser(auth?.user ?? null))
    // Restore the session from the refresh cookie. refreshSession dedupes, so StrictMode's double run is safe.
    refreshSession().finally(() => setStatus('ready'))
    return () => {
      unsubscribe()
    }
  }, [])

  const value = {
    user,
    isAdmin: user?.roles.includes('Admin') ?? false,
    status,
    updateUser: setUser,
    login: async (body: Parameters<typeof authApi.login>[0]) => {
      await authApi.login(body)
    },
    register: async (body: Parameters<typeof authApi.register>[0]) => {
      await authApi.register(body)
    },
    logout: async () => {
      await authApi.logout()
      // Never show one user's data to the next.
      queryClient.removeQueries({ queryKey: ['orders'] })
      queryClient.removeQueries({ queryKey: ['reviews'] })
      queryClient.removeQueries({ queryKey: ['favorites'] })
    },
  }

  return <AuthContext value={value}>{children}</AuthContext>
}
