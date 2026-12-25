import type { AuthResponse, ChangePasswordRequest, UpdateProfileRequest, UserDto } from '../types/auth'
import { api, setSession } from './client'

// docs/api/profile.md. Every call acts on the logged-in user.
export const updateProfile = (body: UpdateProfileRequest) => api<UserDto>('/api/profile', { method: 'PUT', body })

export const setAvatar = (image: string) => api<UserDto>('/api/profile/avatar', { method: 'PUT', body: { image } })

export const deleteAvatar = () => api<void>('/api/profile/avatar', { method: 'DELETE' })

// The server ends every session, this one included, and answers with a new one.
export async function changePassword(body: ChangePasswordRequest) {
  setSession(await api<AuthResponse>('/api/profile/password', { method: 'PUT', body }))
}
