import type { ReactNode } from 'react'

interface Props {
  title: string
  children: ReactNode
  footer: ReactNode
}

export function AuthCard({ title, children, footer }: Props) {
  return (
    <div className="mx-auto w-full max-w-md rounded-card bg-surface p-6 shadow-card sm:p-8">
      <h1 className="mb-6 text-2xl font-bold">{title}</h1>
      {children}
      <p className="mt-6 text-center text-sm text-ink-muted">{footer}</p>
    </div>
  )
}
