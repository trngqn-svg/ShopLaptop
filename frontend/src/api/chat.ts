import type { ChatReplyDto, ChatRequest } from '../types/chat'
import { api } from './client'

// docs/api/chat.md
export const sendChatMessage = (body: ChatRequest) => api<ChatReplyDto>('/api/chat', { method: 'POST', body })

export const recordChatClick = (answerId: string, productId: number) =>
  api<void>(`/api/chat/answers/${answerId}/products/${productId}/click`, { method: 'PUT' })
