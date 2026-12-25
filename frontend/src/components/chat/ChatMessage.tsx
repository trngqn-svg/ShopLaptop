import type { ChatEntry } from '../../hooks/useChat'
import { ProductCard } from '../ProductCard'

interface Props {
  entry: ChatEntry
}

export function ChatMessage({ entry }: Props) {
  const mine = entry.role === 'user'
  return (
    <div className="flex flex-col gap-3">
      <p className={`max-w-[85%] rounded-card px-3 py-2 text-sm break-words whitespace-pre-wrap ${mine ? 'self-end bg-primary text-white' : 'self-start bg-canvas'}`}>
        <span className="sr-only">{mine ? 'You: ' : 'Assistant: '}</span>
        {entry.content}
      </p>
      {!!entry.products?.length && (
        <ul aria-label="Recommended laptops" className="flex flex-col gap-3">
          {entry.products.map((product) => (
            <li key={product.id} className="flex">
              <ProductCard product={product} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
