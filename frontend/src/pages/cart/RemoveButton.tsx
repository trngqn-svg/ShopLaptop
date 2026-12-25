import { Trash2 } from 'lucide-react'

interface Props {
  productName: string
  onClick: () => void
}

export function RemoveButton({ productName, onClick }: Props) {
  return (
    <span className="group relative inline-flex">
      <button
        type="button"
        aria-label={`Remove ${productName} from cart`}
        onClick={onClick}
        className="cursor-pointer rounded-control p-2 text-ink-muted transition duration-150 hover:bg-danger-soft hover:text-danger focus-visible:text-danger active:scale-95 motion-reduce:transition-none"
      >
        <Trash2 aria-hidden="true" className="size-5" />
      </button>
      {/* The label above says the same to screen readers. */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute right-0 bottom-full z-10 mb-1 rounded-control bg-ink px-2 py-1 text-xs whitespace-nowrap text-white opacity-0 transition-opacity duration-150 group-hover:opacity-100 group-has-focus-visible:opacity-100"
      >
        Remove
      </span>
    </span>
  )
}
