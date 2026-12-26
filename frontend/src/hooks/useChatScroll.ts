import { useEffect, useRef } from 'react'
import type { ChatEntry } from './useChat'

const NEAR_END = 48 // px
const GAP = 16 // px kept above a question

// Follows the conversation, unless the visitor scrolled up to read. Children with data-role="user" are the questions.
export function useChatScroll(entries: ChatEntry[], isPending: boolean, isUnanswered: boolean) {
  const listRef = useRef<HTMLDivElement>(null)
  const atEnd = useRef(true)
  const seen = useRef(0)

  useEffect(() => {
    const list = listRef.current!
    const waiting = entries.at(-1)?.role === 'user'
    if (waiting && entries.length > seen.current) atEnd.current = true // just asked: always show it
    seen.current = entries.length
    if (!atEnd.current) return
    // An answer can be longer than the window: put its question at the top, so it is read from the start.
    const question = [...list.querySelectorAll<HTMLElement>('[data-role="user"]')].at(-1)
    list.scrollTop = waiting ? list.scrollHeight : (question?.offsetTop ?? 0) - GAP
  }, [entries, isPending, isUnanswered])

  const onScroll = () => {
    const list = listRef.current!
    atEnd.current = list.scrollHeight - list.scrollTop - list.clientHeight < NEAR_END
  }
  return { listRef, onScroll }
}
