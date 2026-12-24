import { CloudOff, RotateCw } from 'lucide-react'
import { Button } from './Button'

interface Props {
  title: string // what failed, in the customer's words
  message?: string
  // Given when content could not load: shows a calm full panel with a retry button instead of the red notice.
  onRetry?: () => void
  retrying?: boolean
}

export function ErrorState({ title, message, onRetry, retrying = false }: Props) {
  if (!onRetry)
    return (
      <div role="alert" className="rounded-card bg-danger-soft px-6 py-10 text-center">
        <p className="font-semibold text-danger">{title}</p>
        {message && <p className="mt-1 text-sm text-ink-muted">{message}</p>}
      </div>
    )

  return (
    <div role="alert" className="flex flex-col items-center rounded-card bg-surface px-6 py-16 text-center shadow-card">
      <span className="rounded-full bg-primary-soft p-4 text-primary">
        <CloudOff aria-hidden="true" className="size-8" />
      </span>
      <p className="mt-4 text-lg font-semibold">{title}</p>
      {message && <p className="mt-1 max-w-md text-sm text-ink-muted">{message}</p>}
      <Button className="mt-6" onClick={onRetry} disabled={retrying}>
        <RotateCw aria-hidden="true" className={`size-4 ${retrying ? 'animate-spin motion-reduce:animate-none' : ''}`} />
        {retrying ? 'Trying again…' : 'Try again'}
      </Button>
    </div>
  )
}
