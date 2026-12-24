import { ChevronDown } from 'lucide-react'
import type { ReactNode } from 'react'

interface Props {
  title: string
  children: ReactNode
}

// One foldable group of filters. Open at first; the browser keeps the open state and handles the keyboard.
export function FilterSection({ title, children }: Props) {
  return (
    <details open className="group">
      <summary className="flex cursor-pointer list-none items-center justify-between rounded-control py-1 text-sm font-semibold hover:text-primary [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown aria-hidden="true" className="size-4 text-ink-muted transition-transform group-open:rotate-180" />
      </summary>
      <div className="pt-2">{children}</div>
    </details>
  )
}
