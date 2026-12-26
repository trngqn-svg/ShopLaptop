import { Sparkles } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { useChat } from '../../hooks/useChat'
import { Button } from '../Button'
import { ChatPanel, type ChatView } from './ChatPanel'

// The assistant's button in the corner and its window. Closing or minimizing keeps the conversation.
export function ChatWidget() {
  const chat = useChat()
  const [view, setView] = useState<ChatView>('closed')
  // Phones: the cart page has a checkout bar at the bottom, so the button sits above it and shows only its icon.
  const aboveBar = useLocation().pathname === '/cart'
  const openButton = useRef<HTMLDivElement>(null)
  const wasClosed = useRef(true)
  const closed = view === 'closed'

  // Closing returns keyboard focus to the button.
  useEffect(() => {
    if (closed && !wasClosed.current) openButton.current?.querySelector('button')?.focus()
    wasClosed.current = closed
  }, [closed])

  return (
    <>
      <div
        ref={openButton}
        inert={!closed}
        className={`fixed right-4 z-10 transition-opacity duration-200 motion-reduce:transition-none sm:right-6 ${aboveBar ? 'bottom-24 md:bottom-6' : 'bottom-4 sm:bottom-6'} ${closed ? '' : 'opacity-0'}`}
      >
        <Button aria-haspopup="dialog" className="rounded-full! px-5! py-3! shadow-card-hover hover:-translate-y-0.5" onClick={() => setView('open')}>
          <Sparkles aria-hidden="true" className="size-5" />
          <span className={aboveBar ? 'max-md:sr-only' : ''}>AI Assistant</span>
        </Button>
      </div>
      <ChatPanel chat={chat} view={view} aboveBar={aboveBar} onChange={setView} />
    </>
  )
}
