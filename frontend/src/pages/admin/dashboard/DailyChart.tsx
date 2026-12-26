import { useState } from 'react'
import { formatCompact, formatDay } from '../../../lib/format'
import { niceMax } from '../../../lib/niceMax'
import { SectionCard } from '../SectionCard'

interface Props {
  title: string
  unit: string // column heading of the table, e.g. "Revenue"
  days: { date: string; value: number }[]
  format: (value: number) => string
  emptyText: string
}

// One bar per day. The bars are for the mouse and the eye; the table below holds the same numbers for everyone else.
export function DailyChart({ title, unit, days, format, emptyText }: Props) {
  const [hovered, setHovered] = useState<number | null>(null)
  const max = niceMax(Math.max(...days.map((d) => d.value)))
  const isEmpty = days.every((d) => d.value === 0)
  const shown = hovered === null ? undefined : days[hovered] // undefined too when a shorter period just replaced a longer one
  const position = hovered === null ? 0 : (hovered + 0.5) / days.length
  const labels = [days[0], days[Math.floor(days.length / 2)], days[days.length - 1]]

  return (
    <SectionCard title={title}>
      {isEmpty ? (
        <p className="flex h-48 items-center justify-center rounded-control bg-canvas px-4 text-center text-sm text-ink-muted">{emptyText}</p>
      ) : (
        <div aria-hidden="true" className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-3 gap-y-2 text-xs text-ink-muted tabular-nums">
          <div className="flex h-48 flex-col justify-between text-right *:h-0 *:-translate-y-2">
            {[max, max / 2, 0].map((tick) => <span key={tick}>{formatCompact(tick)}</span>)}
          </div>
          <div className="relative h-48" onPointerLeave={() => setHovered(null)}>
            <div className="absolute inset-0 flex flex-col justify-between *:border-t *:border-border"><i /><i /><i /></div>
            <div className="relative flex h-full gap-px sm:gap-0.5">
              {days.map((d, i) => (
                // The whole column reacts, not only the bar.
                <div key={d.date} onPointerEnter={() => setHovered(i)} className={`flex min-w-0 flex-1 items-end justify-center ${i === hovered ? 'bg-ink/5' : ''}`}>
                  <div style={{ height: `${(d.value / max) * 100}%` }} className={`w-full max-w-6 rounded-t-sm ${i === hovered ? 'bg-primary-hover' : 'bg-primary'}`} />
                </div>
              ))}
            </div>
            {shown && (
              <div
                style={{ left: `${position * 100}%`, transform: `translateX(-${position * 100}%)` }}
                className="pointer-events-none absolute top-0 z-10 rounded-control border border-border bg-surface px-3 py-2 whitespace-nowrap shadow-card-hover"
              >
                <p>{formatDay(shown.date)}</p>
                <p className="text-sm font-semibold text-ink">{format(shown.value)}</p>
              </div>
            )}
          </div>
          <div className="col-start-2 flex justify-between">
            {labels.map((d) => <span key={d.date}>{formatDay(d.date)}</span>)}
          </div>
        </div>
      )}
      {!isEmpty && (
        <details className="text-sm">
          <summary className="w-fit cursor-pointer rounded-control font-medium text-primary hover:underline">Show as table</summary>
          <div className="mt-3 max-h-60 overflow-y-auto">
            <table className="w-full tabular-nums [&_td]:py-1.5 [&_th]:py-1.5 [&_tr]:border-b [&_tr]:border-border">
              <thead className="text-left text-ink-muted"><tr><th scope="col" className="font-medium">Day</th><th scope="col" className="text-right font-medium">{unit}</th></tr></thead>
              <tbody>{days.map((d) => <tr key={d.date}><td>{formatDay(d.date)}</td><td className="text-right">{format(d.value)}</td></tr>)}</tbody>
            </table>
          </div>
        </details>
      )}
    </SectionCard>
  )
}
