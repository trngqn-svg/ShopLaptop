import type { ReactNode } from 'react'
import { SectionCard } from '../SectionCard'

interface Props {
  title: string
  rows: { label: string; count: number; note?: ReactNode }[]
  emptyText: string
  footnote?: string
}

// Amounts next to each other as bars. The numbers are written out, so the bars are only for the eye.
export function BarListCard({ title, rows, emptyText, footnote }: Props) {
  const max = Math.max(...rows.map((r) => r.count))
  return (
    <SectionCard title={title}>
      {rows.every((r) => r.count === 0) ? (
        <p className="text-sm text-ink-muted">{emptyText}</p>
      ) : (
        <ul className="flex flex-col gap-3 text-sm">
          {rows.map((r) => (
            <li key={r.label} className="flex flex-col gap-1">
              <div className="flex items-start justify-between gap-3">
                <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-medium wrap-anywhere">{r.label}{r.note}</span>
                <span className="shrink-0 tabular-nums">{r.count}<span className="sr-only"> {r.count === 1 ? 'answer' : 'answers'}</span></span>
              </div>
              <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-canvas">
                <div style={{ width: `${(r.count / max) * 100}%` }} className="h-full rounded-full bg-primary" />
              </div>
            </li>
          ))}
        </ul>
      )}
      {footnote && <p className="text-xs text-ink-muted">{footnote}</p>}
    </SectionCard>
  )
}
