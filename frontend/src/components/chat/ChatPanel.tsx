import { useEffect, useRef, type CSSProperties } from 'react'
import type { useChat } from '../../hooks/useChat'
import { useKeyboardInset } from '../../hooks/useKeyboardInset'
import { ChatForm } from './ChatForm'
import { ChatHeader } from './ChatHeader'
import { ChatLog } from './ChatLog'

export type ChatView = 'closed' | 'open' | 'minimized'

interface Props {
  chat: ReturnType<typeof useChat>
  view: ChatView
  aboveBar: boolean // the page has its own bar at the bottom of small screens
  onChange: (view: ChatView) => void
}

// A bottom sheet on phones, a floating window from sm up. It stays mounted while closed, so it can slide out and keeps its scroll position.
export function ChatPanel({ chat, view, aboveBar, onChange }: Props) {
  const panelRef = useRef<HTMLElement>(null)
  const inputRef = useRef<HTMLTextAreaElement>(null)
  const keyboard = useKeyboardInset()
  const minimized = view === 'minimized'

  // On touch screens focusing the field would open the keyboard over the suggested questions.
  useEffect(() => {
    if (view === 'open') (matchMedia('(hover: hover)').matches ? inputRef : panelRef).current?.focus({ preventScroll: true })
  }, [view])

  const size = minimized
    ? `h-16 ${aboveBar ? 'bottom-24 md:bottom-6' : 'bottom-0 sm:bottom-6'}`
    : 'bottom-(--keyboard) h-[min(92dvh,calc(100dvh-var(--keyboard)-0.5rem))] sm:bottom-[calc(var(--keyboard)+1.5rem)] sm:h-150 sm:max-h-[calc(100dvh-var(--keyboard)-3rem)]'
  return (
    <section
      ref={panelRef}
      role="dialog"
      aria-label="Laptop Assistant"
      tabIndex={-1}
      inert={view === 'closed'}
      onKeyDown={(e) => e.key === 'Escape' && onChange('closed')}
      style={{ '--keyboard': `${keyboard}px` } as CSSProperties}
      className={`fixed inset-x-0 z-20 flex flex-col overflow-hidden rounded-t-panel border border-border bg-surface shadow-card-hover outline-none transition-[opacity,translate,height] duration-200 ease-out motion-reduce:transition-none sm:right-6 sm:left-auto sm:w-100 sm:rounded-panel ${size} ${view === 'closed' ? 'translate-y-6 opacity-0' : ''}`}
    >
      <ChatHeader
        minimized={minimized}
        canStartOver={chat.entries.length > 0}
        onStartOver={() => { chat.startOver(); onChange('open') }}
        onToggleMinimized={() => onChange(minimized ? 'open' : 'minimized')}
        onClose={() => onChange('closed')}
      />
      <div inert={minimized} className="flex min-h-0 flex-1 flex-col">
        <ChatLog chat={chat} />
        <ChatForm busy={chat.isPending} inputRef={inputRef} onSend={chat.send} />
      </div>
    </section>
  )
}
