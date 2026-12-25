import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

interface Props {
  title: string
  icon?: LucideIcon
  message?: string
  action?: ReactNode
}

export function EmptyState({ title, icon: Icon, message, action }: Props) {
  return (
    <div className="rounded-card border border-dashed border-border bg-surface px-6 py-12 text-center">
      {Icon && (
        <span className="mb-4 inline-flex rounded-full bg-primary-soft p-4 text-primary">
          <Icon aria-hidden="true" className="size-8" />
        </span>
      )}
      <p className="font-semibold">{title}</p>
      {message && <p className="mt-1 text-sm text-ink-muted">{message}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}
