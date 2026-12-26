import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { recordChatClick, sendChatMessage } from '../api/chat'
import type { ProductSummaryDto } from '../types/catalog'
import type { ChatMessageDto } from '../types/chat'

const MAX_SENT = 10 // the most messages the API takes

export interface ChatEntry extends ChatMessageDto {
  products?: ProductSummaryDto[]
  answerId?: string | null
  isBasic?: boolean
}

// In the background: a failure must never delay or bother the visitor.
function chooseProduct(entry: ChatEntry, productId: number) {
  if (entry.answerId) recordChatClick(entry.answerId, productId).catch(() => {})
}

// One conversation, kept in memory only. A question joins the history once it is answered, so a failed one can be sent again.
export function useChat() {
  const [entries, setEntries] = useState<ChatEntry[]>([])
  const send = useMutation({
    mutationFn: (content: string) =>
      sendChatMessage({
        messages: [...entries.map((e) => ({ role: e.role, content: e.content })), { role: 'user' as const, content }].slice(-MAX_SENT),
      }),
    onSuccess: ({ reply, products, answerId, isBasic }, content) =>
      setEntries((old) => [...old, { role: 'user', content }, { role: 'assistant', content: reply, products, answerId, isBasic }]),
  })
  return {
    entries: send.isPending ? [...entries, { role: 'user' as const, content: send.variables }] : entries,
    isPending: send.isPending,
    error: send.error,
    send: send.mutate,
    chooseProduct,
  }
}
