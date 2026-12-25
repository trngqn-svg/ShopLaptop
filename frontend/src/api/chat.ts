import type { ChatReplyDto, ChatRequest } from '../types/chat'
import { api } from './client'

// docs/api/chat.md
export const sendChatMessage = (body: ChatRequest) => api<ChatReplyDto>('/api/chat', { method: 'POST', body })
