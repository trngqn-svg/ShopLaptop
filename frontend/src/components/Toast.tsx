import { CircleCheck, X } from 'lucide-react'

interface Props {
  message: string | null
  onClose: () => void
}

// Success notice. The status region is always in the page, so screen readers announce a message when it appears.
export function Toast({ message, onClose }: Props) {
  return (
    <div role="status" className="pointer-events-none fixed inset-x-4 bottom-4 z-30 flex justify-center sm:left-auto sm:right-6 sm:bottom-6">
      {message && (
        <div className="pointer-events-auto flex max-w-sm items-center gap-3 rounded-card border border-border bg-surface px-4 py-3 text-sm shadow-card-hover transition duration-200 starting:translate-y-2 starting:opacity-0 motion-reduce:transition-none">
          <CircleCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
          <p className="min-w-0 break-words">{message}</p>
          <button type="button" aria-label="Dismiss" onClick={onClose} className="cursor-pointer rounded-control p-1 text-ink-muted transition-colors hover:text-ink">
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      )}
    </div>
  )
}
