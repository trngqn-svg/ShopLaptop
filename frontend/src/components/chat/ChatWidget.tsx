import { MessageCircle } from 'lucide-react'
import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useChat } from '../../hooks/useChat'
import { Button } from '../Button'
import { ChatPanel } from './ChatPanel'

// The assistant's button in the corner and its panel. Closing the panel keeps the conversation.
export function ChatWidget() {
  const chat = useChat()
  const [open, setOpen] = useState(false)
  const openButton = useRef<HTMLDivElement>(null)

  const close = () => {
    flushSync(() => setOpen(false))
    openButton.current?.querySelector('button')?.focus()
  }

  if (open) return <ChatPanel chat={chat} onClose={close} />
  return (
    <div ref={openButton} className="fixed right-4 bottom-4 z-10 sm:right-6 sm:bottom-6">
      <Button aria-haspopup="dialog" className="shadow-card-hover" onClick={() => setOpen(true)}>
        <MessageCircle aria-hidden="true" className="size-5" />
        Ask for advice
      </Button>
    </div>
  )
}
