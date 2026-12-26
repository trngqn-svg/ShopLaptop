import { useId, type ReactNode } from 'react'

// A titled block of an admin form or detail page.
export function SectionCard({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="flex flex-col gap-4 rounded-card border border-border bg-surface p-5">
      <h2 id={id} className="font-semibold">{title}</h2>
      {children}
    </section>
  )
}
