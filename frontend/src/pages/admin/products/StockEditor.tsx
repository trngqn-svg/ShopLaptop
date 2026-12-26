import { Pencil } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { StockBadge } from '../../../components/StockBadge'
import { StockInput } from './StockInput'

interface Props {
  productId: number
  name: string
  stock: number
  editing: boolean // held by the parent, because the row's menu can start it too
  onEditingChange: (editing: boolean) => void
}

// The stock count, with a button that turns it into an input.
export function StockEditor({ productId, name, stock, editing, onEditingChange }: Props) {
  const editButton = useRef<HTMLButtonElement>(null)
  const wasEditing = useRef(editing)

  // Give keyboard focus back when the input goes away.
  useEffect(() => {
    if (wasEditing.current && !editing) editButton.current?.focus({ preventScroll: true })
    wasEditing.current = editing
  }, [editing])

  if (editing) return <StockInput productId={productId} name={name} stock={stock} onClose={() => onEditingChange(false)} />
  return (
    <div className="flex items-center gap-2">
      <div>
        <p className="font-medium tabular-nums">{stock}</p>
        <StockBadge stock={stock} />
      </div>
      <button
        ref={editButton}
        type="button"
        aria-label={`Edit stock of ${name}`}
        title="Edit stock"
        onClick={() => onEditingChange(true)}
        className="cursor-pointer rounded-control p-1.5 text-ink-muted transition-colors duration-150 hover:bg-border hover:text-ink"
      >
        <Pencil aria-hidden="true" className="size-3.5" />
      </button>
    </div>
  )
}
