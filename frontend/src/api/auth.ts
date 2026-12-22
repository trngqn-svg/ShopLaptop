import type { AuthResponse, LoginRequest, RegisterRequest } from '../types/auth'
import { api, setSession } from './client'

// docs/api/auth.md. Successful calls store the access token in memory; the refresh cookie is set by the server.
export async function register(body: RegisterRequest) {
  const auth = await api<AuthResponse>('/api/auth/register', { method: 'POST', body })
  setSession(auth)
  return auth
}

export async function login(body: LoginRequest) {
  const auth = await api<AuthResponse>('/api/auth/login', { method: 'POST', body })
  setSession(auth)
  return auth
}

export async function logout() {
  try {
    await api<void>('/api/auth/logout', { method: 'POST' })
  } finally {
    setSession(null)
  }
}
