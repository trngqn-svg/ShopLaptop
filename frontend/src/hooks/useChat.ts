import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'
import { recordChatClick, sendChatMessage } from '../api/chat'
import type { ProductSummaryDto } from '../types/catalog'
import type { ChatMessageDto } from '../types/chat'
import { useAuth } from './useAuth'

const MAX_SENT = 10 // the most messages the API takes
const STORAGE_KEY = 'shoplaptop.chat' // this tab only: the server never stores messages

export interface ChatEntry extends ChatMessageDto {
  products?: ProductSummaryDto[]
  answerId?: string | null
  isBasic?: boolean
}

// A guest keeps the conversation after logging in. Nobody sees the one of a user who logged out.
function load(owner: string | null): ChatEntry[] {
  try {
    const saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? 'null') as { owner: string | null; entries: ChatEntry[] } | null
    return saved && Array.isArray(saved.entries) && (saved.owner === null || saved.owner === owner) ? saved.entries : []
  } catch {
    return []
  }
}

function save(owner: string | null, entries: ChatEntry[]) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ owner, entries }))
  } catch {
    // Storage is full or blocked: the conversation still works until the page is reloaded.
  }
}

// In the background: a failure must never delay or bother the visitor.
function chooseProduct(entry: ChatEntry, productId: number) {
  if (entry.answerId) recordChatClick(entry.answerId, productId).catch(() => {})
}

// One conversation. A question without an answer stays visible, but is not sent along with later ones.
export function useChat() {
  const owner = useAuth().user?.id ?? null
  const [entries, setEntries] = useState(() => load(owner))
  const conversation = useRef(0)
  useEffect(() => save(owner, entries), [owner, entries])

  const { mutate, reset, isPending, error } = useMutation({
    mutationFn: ({ messages }: { messages: ChatMessageDto[]; conversation: number }) => sendChatMessage({ messages }),
    onSuccess: ({ reply, products, answerId, isBasic }, sent) => {
      if (sent.conversation !== conversation.current) return // the visitor started over in the meantime
      setEntries((old) => [...old, { role: 'assistant', content: reply, products, answerId, isBasic }])
    },
  })

  const ask = (all: ChatEntry[]) => {
    const messages = all
      .filter((e, i) => e.role === 'assistant' || i === all.length - 1 || all[i + 1].role === 'assistant')
      .map(({ role, content }) => ({ role, content }))
      .slice(-MAX_SENT)
    mutate({ messages, conversation: conversation.current })
  }

  return {
    entries,
    isPending,
    error,
    // Also true after a reload that cut off the answer.
    isUnanswered: !isPending && entries.at(-1)?.role === 'user',
    send: (content: string) => {
      if (isPending) return
      const next: ChatEntry[] = [...entries, { role: 'user', content }]
      setEntries(next)
      ask(next)
    },
    retry: () => ask(entries),
    startOver: () => {
      conversation.current++
      setEntries([])
      reset()
    },
    chooseProduct,
  }
}
