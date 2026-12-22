// Mirrors the DTOs in docs/api/auth.md.
export type Role = 'Customer' | 'Admin'

export interface UserDto {
  id: string
  email: string
  fullName: string
  roles: Role[]
}

export interface AuthResponse {
  accessToken: string
  expiresAt: string
  user: UserDto
}
