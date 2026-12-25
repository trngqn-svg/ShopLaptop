import { TriangleAlert } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Button } from '../../components/Button'

interface Props {
  open: boolean
  busy: boolean
  onConfirm: () => void
  onClose: () => void
}

// A native modal <dialog>: the browser keeps focus inside, closes on Escape and gives focus back afterwards.
export function CancelOrderDialog({ open, busy, onConfirm, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (open) ref.current?.showModal()
    else ref.current?.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby="cancel-title"
      aria-describedby="cancel-text"
      onCancel={(e) => busy && e.preventDefault()}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && !busy && onClose()} // the backdrop
      className="m-auto w-full max-w-md rounded-card bg-surface text-ink shadow-card-hover transition duration-200 backdrop:bg-ink/40 open:starting:scale-95 open:starting:opacity-0 motion-reduce:transition-none max-sm:max-w-[calc(100%-2rem)]"
    >
      <div className="flex flex-col items-center gap-2 p-6 text-center">
        <span className="mb-2 inline-flex rounded-full bg-danger-soft p-3 text-danger">
          <TriangleAlert aria-hidden="true" className="size-6" />
        </span>
        <h2 id="cancel-title" className="text-lg font-semibold">Cancel order?</h2>
        <p id="cancel-text" className="text-sm text-ink-muted">The order won’t be delivered. This can’t be undone; to get the items later, you would place a new order.</p>
        <div className="mt-4 flex w-full gap-3 *:flex-1 max-sm:flex-col">
          <Button variant="secondary" disabled={busy} onClick={onClose}>Keep order</Button>
          <Button variant="danger" loading={busy} onClick={onConfirm}>{busy ? 'Cancelling…' : 'Cancel order'}</Button>
        </div>
      </div>
    </dialog>
  )
}
