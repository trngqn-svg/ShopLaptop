import { createContext } from 'react'
import type { LoginRequest, RegisterRequest, UserDto } from '../types/auth'

export interface AuthState {
  user: UserDto | null
  // 'restoring' until the first refresh call (page load) answers, so guarded pages do not redirect too early.
  status: 'restoring' | 'ready'
  login: (body: LoginRequest) => Promise<void>
  register: (body: RegisterRequest) => Promise<void>
  logout: () => Promise<void>
}

export const AuthContext = createContext<AuthState | null>(null)
