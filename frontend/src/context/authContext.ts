import { createContext } from 'react'
import type { LoginRequest, RegisterRequest, UserDto } from '../types/auth'

export interface AuthState {
  user: UserDto | null
  isAdmin: boolean
  // 'restoring' until the first refresh call (page load) answers, so guarded pages do not redirect too early.
  status: 'restoring' | 'ready'
  login: (body: LoginRequest) => Promise<void>
  register: (body: RegisterRequest) => Promise<void>
  logout: () => Promise<void>
  // After the profile page saved a change.
  updateUser: (user: UserDto) => void
}

export const AuthContext = createContext<AuthState | null>(null)
