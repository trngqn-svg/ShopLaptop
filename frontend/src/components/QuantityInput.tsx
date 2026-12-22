interface Props {
  id: string
  label: string
  value: number
  max: number
  onChange: (value: number) => void
  hideLabel?: boolean
}

// A number stepper limited to 1..max.
export function QuantityInput({ id, label, value, max, onChange, hideLabel = false }: Props) {
  const set = (n: number) => onChange(Math.max(1, Math.min(max, Number.isFinite(n) ? Math.trunc(n) : 1)))
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className={hideLabel ? 'sr-only' : 'text-sm font-medium'}>
        {label}
      </label>
      <div className="flex items-center rounded-control border border-border bg-surface">
        <button type="button" className="px-3 py-2 text-ink-muted hover:text-ink disabled:opacity-40" onClick={() => set(value - 1)} disabled={value <= 1} aria-label="Decrease quantity">
          −
        </button>
        <input
          id={id}
          type="number"
          inputMode="numeric"
          min={1}
          max={max}
          value={value}
          onChange={(e) => set(Number(e.target.value))}
          className="w-12 border-x border-border bg-surface py-2 text-center text-sm tabular-nums [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
        />
        <button type="button" className="px-3 py-2 text-ink-muted hover:text-ink disabled:opacity-40" onClick={() => set(value + 1)} disabled={value >= max} aria-label="Increase quantity">
          +
        </button>
      </div>
    </div>
  )
}
