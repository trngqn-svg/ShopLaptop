import { ApiError } from '../../api/client'
import type { useChat } from '../../hooks/useChat'
import { useChatScroll } from '../../hooks/useChatScroll'
import { formatPrice } from '../../lib/format'
import { errorMessage } from '../../lib/problem'
import type { ProductSummaryDto } from '../../types/catalog'
import { ErrorState } from '../ErrorState'
import { ChatMessage } from './ChatMessage'
import { ChatNotice } from './ChatNotice'
import { ChatPrompts } from './ChatPrompts'
import { TypingIndicator } from './TypingIndicator'

const GREETING = 'Hi! I can help you find the right laptop. Tell me your budget and what you need it for.'
const STARTERS = ['Find a laptop for students', 'Gaming laptops under 25 million ₫', 'Best laptops for programming', 'Recommend a lightweight laptop']
const MAX_COMPARED = 3

// Names and prices are spelled out: the assistant only gets the texts of earlier messages, not their cards.
function followUps(products: ProductSummaryDto[]) {
  const names = products.slice(0, MAX_COMPARED).map((p) => p.name)
  const cheapest = Math.min(...products.map((p) => p.finalPrice))
  return [
    ...(names.length > 1 ? [{ label: 'Compare laptops', message: `Compare these laptops: ${names.join(', ')}` }] : []),
    { label: 'Find cheaper options', message: `Find similar laptops under ${formatPrice(cheapest)}` },
  ]
}

export function ChatLog({ chat }: { chat: ReturnType<typeof useChat> }) {
  const { entries, isPending, error, isUnanswered, send, retry, chooseProduct } = chat
  const { listRef, onScroll } = useChatScroll(entries, isPending, isUnanswered)
  const lastProducts = entries.at(-1)?.products ?? []
  // Asking again cannot help once today's messages are used up.
  const canRetry = !(error instanceof ApiError && error.status === 429)

  // The clicked question disappears, so keyboard focus moves to the conversation.
  const choose = (message: string) => {
    listRef.current?.focus()
    send(message)
  }

  return (
    <div ref={listRef} role="log" aria-label="Conversation" aria-busy={isPending} tabIndex={0} onScroll={onScroll} className="relative flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain p-4 focus-visible:-outline-offset-2">
      <ChatNotice />
      <ChatMessage entry={{ role: 'assistant', content: GREETING }} />
      {entries.length === 0 && <div className="pl-10"><ChatPrompts label="Suggested questions" prompts={STARTERS.map((label) => ({ label }))} onChoose={choose} /></div>}
      {entries.map((entry, i) => (
        <div key={i} data-role={entry.role}>
          <ChatMessage entry={entry} onChooseProduct={chooseProduct} />
        </div>
      ))}
      {lastProducts.length > 0 && <div className="pl-10"><ChatPrompts label="Next steps" prompts={followUps(lastProducts)} onChoose={choose} /></div>}
      {isPending && <TypingIndicator />}
      {isUnanswered && <ErrorState compact title={error ? errorMessage(error) : 'This message was not answered.'} onRetry={canRetry ? retry : undefined} />}
    </div>
  )
}
