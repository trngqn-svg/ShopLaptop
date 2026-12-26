import type { LucideIcon } from 'lucide-react'

export interface Stat {
  label: string
  hint?: string
  value: number | undefined // undefined while unknown
  icon: LucideIcon
  tone: string // colours of the icon
  highlight?: boolean // needs the admin's attention
}

// The row of totals above an admin table.
export function StatCards({ stats }: { stats: Stat[] }) {
  return (
    <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {stats.map(({ label, hint, value, icon: Icon, tone, highlight }) => (
        <div key={label} className={`flex items-center gap-3 rounded-card border p-3 sm:px-4 ${highlight ? 'border-warning/40 bg-warning-soft/50' : 'border-border bg-surface'}`}>
          <span className={`rounded-control p-2 max-sm:hidden ${tone}`}>
            <Icon aria-hidden="true" className="size-5" />
          </span>
          <div className="flex min-w-0 flex-col-reverse">
            <dt className="text-xs text-ink-muted">{label}{hint && <span className="max-sm:hidden"> ({hint})</span>}</dt>
            <dd className="text-xl font-bold tabular-nums">{value ?? '–'}</dd>
          </div>
        </div>
      ))}
    </dl>
  )
}
