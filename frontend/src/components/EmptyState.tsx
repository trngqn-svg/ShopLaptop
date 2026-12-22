import type { ReactNode } from 'react'

interface Props {
  title: string
  message?: string
  action?: ReactNode
}

export function EmptyState({ title, message, action }: Props) {
  return (
    <div className="rounded-card border border-dashed border-border bg-surface px-6 py-12 text-center">
      <p className="font-semibold">{title}</p>
      {message && <p className="mt-1 text-sm text-ink-muted">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
