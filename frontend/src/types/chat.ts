import type { ProductSummaryDto } from './catalog'

// Mirrors the DTOs in docs/api/chat.md.
export interface ChatMessageDto {
  role: 'user' | 'assistant'
  content: string
}

export interface ChatRequest {
  messages: ChatMessageDto[]
}

export interface ChatReplyDto {
  reply: string
  products: ProductSummaryDto[]
  answerId: string | null // null when the answer was not recorded
  isBasic: boolean // true = found by word matching, no AI used
}
