// Mirrors the DTOs in docs/api/auth.md and docs/api/profile.md.
export type Role = 'Customer' | 'Admin'

export interface UserDto {
  id: string
  email: string
  fullName: string
  phoneNumber: string | null
  avatar: string | null // JPEG data URL
  roles: Role[]
}

export interface AuthResponse {
  accessToken: string
  expiresAt: string
  user: UserDto
}

export interface RegisterRequest {
  email: string
  password: string
  fullName: string
}

export interface LoginRequest {
  email: string
  password: string
}

export interface UpdateProfileRequest {
  fullName: string
  phoneNumber: string | null
}

export interface ChangePasswordRequest {
  currentPassword: string
  newPassword: string
}
