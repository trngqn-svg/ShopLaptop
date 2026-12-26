import type { ReactNode } from 'react'

export interface Column {
  label: string
  align?: 'right'
  className?: string // e.g. a width
}

interface Props {
  columns: Column[]
  children: ReactNode // <tr>s
  busy?: boolean // the rows are about to be replaced
}

// The one table look of the admin area. From lg up the header sticks under the site header; below, the table scrolls sideways.
// `relative` keeps screen-reader-only text inside the scrolling box.
export function DataTable({ columns, children, busy = false }: Props) {
  return (
    <div className="relative overflow-x-auto rounded-card border border-border bg-surface lg:overflow-visible">
      <table
        aria-busy={busy}
        className={`w-full min-w-2xl text-sm transition-opacity duration-150 [&_td]:px-4 [&_td]:py-3 [&_tbody_tr]:border-t [&_tbody_tr]:border-border [&_tbody_tr]:transition-colors [&_tbody_tr]:hover:bg-canvas/60 ${busy ? 'opacity-50' : ''}`}
      >
        <thead className="text-left text-ink-muted">
          <tr>
            {columns.map((c) => (
              <th key={c.label} scope="col" className={`bg-surface px-4 py-3 font-medium shadow-[inset_0_-1px_var(--color-border)] first:rounded-tl-card last:rounded-tr-card lg:sticky lg:top-16 lg:z-10 ${c.align === 'right' ? 'text-right' : ''} ${c.className ?? ''}`}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  )
}
