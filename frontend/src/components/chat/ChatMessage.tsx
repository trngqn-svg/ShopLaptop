import type { ChatEntry } from '../../hooks/useChat'
import { ProductCard } from '../ProductCard'

interface Props {
  entry: ChatEntry
  onChooseProduct: (entry: ChatEntry, productId: number) => void
}

export function ChatMessage({ entry, onChooseProduct }: Props) {
  const mine = entry.role === 'user'
  return (
    <div className="flex flex-col gap-3">
      <p className={`max-w-[85%] rounded-card px-3 py-2 text-sm break-words whitespace-pre-wrap ${mine ? 'self-end bg-primary text-white' : 'self-start bg-canvas'}`}>
        <span className="sr-only">{mine ? 'You: ' : 'Assistant: '}</span>
        {entry.content}
      </p>
      {entry.isBasic && <p className="text-xs text-ink-muted">Automatic answer, no AI used</p>}
      {!!entry.products?.length && (
        <ul aria-label="Recommended laptops" className="flex flex-col gap-3">
          {entry.products.map((product) => (
            <li key={product.id} className="flex">
              <ProductCard product={product} onChoose={() => onChooseProduct(entry, product.id)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
