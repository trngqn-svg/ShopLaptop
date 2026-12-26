import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router'

export interface Stat {
  label: string
  hint?: string
  value: number | string | undefined // undefined while unknown
  icon: LucideIcon
  tone: string // colours of the icon
  highlight?: boolean // needs the admin's attention
  to?: string // makes the whole card a link to the rows it counts
}

// The row of totals above an admin table.
export function StatCards({ stats }: { stats: Stat[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {stats.map(({ label, hint, value, icon: Icon, tone, highlight, to }) => (
        <div key={label} className={`relative flex items-center gap-3 rounded-card border p-3 sm:px-4 ${to ? 'transition-shadow duration-150 hover:shadow-card-hover' : ''} ${highlight ? 'border-warning/40 bg-warning-soft/50' : 'border-border bg-surface'}`}>
          <span className={`rounded-control p-2 max-sm:hidden ${tone}`}>
            <Icon aria-hidden="true" className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col-reverse">
            <dt className="text-xs text-ink-muted">{to ? <Link to={to} className="after:absolute after:inset-0 after:rounded-card">{label}</Link> : label}{hint && <span className="max-sm:hidden"> ({hint})</span>}</dt>
            <dd className="text-xl font-bold wrap-anywhere tabular-nums max-sm:text-lg">{value ?? '–'}</dd>
          </div>
        </div>
      ))}
    </dl>
  )
}
