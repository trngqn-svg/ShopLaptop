import { CloudOff, RotateCw, TriangleAlert } from 'lucide-react'
import { Button } from './Button'

interface Props {
  title: string // what failed, in the customer's words
  message?: string
  // Given when content could not load: shows a calm full panel with a retry button instead of the red notice.
  onRetry?: () => void
  retrying?: boolean
  // A small alert box with an icon, for the top of a form or list. Can also offer a retry.
  compact?: boolean
}

export function ErrorState({ title, message, onRetry, retrying = false, compact = false }: Props) {
  if (compact)
    return (
      <div role="alert" className="flex items-start gap-3 rounded-control bg-danger-soft px-4 py-3 text-sm text-danger transition duration-200 starting:opacity-0 motion-reduce:transition-none">
        <TriangleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
        <div>
          <p className="font-medium">{title}</p>
          {message && <p className="mt-1 text-ink-muted">{message}</p>}
          {onRetry && (
            <button type="button" onClick={onRetry} disabled={retrying} className="mt-1 cursor-pointer rounded-control font-medium underline underline-offset-2 disabled:cursor-not-allowed disabled:opacity-50">
              {retrying ? 'Trying again…' : 'Try again'}
            </button>
          )}
        </div>
      </div>
    )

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
