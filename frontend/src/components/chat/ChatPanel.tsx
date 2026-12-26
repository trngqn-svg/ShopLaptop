import { X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import type { useChat } from '../../hooks/useChat'
import { errorMessage } from '../../lib/problem'
import { ErrorState } from '../ErrorState'
import { ChatForm } from './ChatForm'
import { ChatMessage } from './ChatMessage'

interface Props {
  chat: ReturnType<typeof useChat>
  onClose: () => void
}

export function ChatPanel({ chat, onClose }: Props) {
  const { entries, isPending, error, send, chooseProduct } = chat
  const listRef = useRef<HTMLDivElement>(null)

  // Show an error, which is at the end. Otherwise put the newest question at the top, so its answer is read from the start.
  useEffect(() => {
    const list = listRef.current!
    const questions = list.querySelectorAll<HTMLElement>('[data-role="user"]')
    list.scrollTop = error ? list.scrollHeight : (questions[questions.length - 1]?.offsetTop ?? 0)
  }, [entries.length, error])

  return (
    <section
      role="dialog"
      aria-label="Shopping assistant"
      onKeyDown={(e) => e.key === 'Escape' && onClose()}
      className="fixed inset-x-4 bottom-4 z-20 flex h-144 max-h-[calc(100dvh-2rem)] flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card-hover transition duration-200 starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none sm:left-auto sm:right-6 sm:bottom-6 sm:w-96"
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-3">
        <h2 className="font-semibold">Shopping assistant</h2>
        <button type="button" aria-label="Close chat" onClick={onClose} className="cursor-pointer rounded-control p-1 text-ink-muted transition-colors hover:text-ink">
          <X aria-hidden="true" className="size-5" />
        </button>
      </div>
      <div ref={listRef} role="log" aria-busy={isPending} className="relative flex flex-1 flex-col gap-4 overflow-y-auto p-4">
        <p className="text-xs text-ink-muted">
          Answers come from AI and can be wrong. Messages are processed by Google and may be read by reviewers, so don’t share personal information. For ages 18 and over.
          We record the filters used and the laptops suggested, never your messages or who you are.
        </p>
        {entries.length === 0 && <p className="text-sm">Tell me your budget and what you need a laptop for, and I’ll suggest a few.</p>}
        {entries.map((entry, i) => (
          <div key={i} data-role={entry.role}>
            <ChatMessage entry={entry} onChooseProduct={chooseProduct} />
          </div>
        ))}
        {isPending && <p className="text-sm text-ink-muted">Looking for laptops…</p>}
        {error && !isPending && <ErrorState compact title={errorMessage(error)} />}
      </div>
      <ChatForm busy={isPending} onSend={(text, onFail) => send(text, { onError: onFail })} />
    </section>
  )
}
