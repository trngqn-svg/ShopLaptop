import type { ChatEntry } from '../../hooks/useChat'
import { recommendReason } from '../../lib/recommendReason'
import { AssistantAvatar } from './AssistantAvatar'
import { ChatProductCard } from './ChatProductCard'
import { ChatText } from './ChatText'

interface Props {
  entry: ChatEntry
  onChooseProduct?: (entry: ChatEntry, productId: number) => void
}

export function ChatMessage({ entry, onChooseProduct }: Props) {
  if (entry.role === 'user')
    return (
      <p className="ml-auto w-fit max-w-[85%] rounded-panel rounded-br-sm bg-primary px-3.5 py-2.5 text-sm break-words whitespace-pre-wrap text-white">
        <span className="sr-only">You: </span>
        {entry.content}
      </p>
    )

  const products = entry.products ?? []
  return (
    <div className="flex items-start gap-2">
      <AssistantAvatar />
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="w-fit max-w-full rounded-panel rounded-tl-sm bg-canvas px-3.5 py-2.5 text-sm break-words">
          <span className="sr-only">Assistant: </span>
          <ChatText text={entry.content} />
        </div>
        {entry.isBasic && <p className="text-xs text-ink-muted">Automatic answer, no AI used</p>}
        {products.length > 0 && (
          <ul aria-label="Recommended laptops" className="flex flex-col gap-3">
            {products.map((product) => (
              <li key={product.id}>
                <ChatProductCard product={product} reason={recommendReason(product, products, !!entry.isBasic)} onChoose={() => onChooseProduct?.(entry, product.id)} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )
}
