import type { SelectHTMLAttributes } from 'react'

interface Props extends SelectHTMLAttributes<HTMLSelectElement> {
  id: string
  label: string
  options: { value: string; label: string }[]
  // inline: label beside the select (toolbars); stacked: label above, like FormField (forms).
  layout?: 'inline' | 'stacked'
  error?: string
}

export function SelectField({ id, label, options, layout = 'inline', error, className = '', ...rest }: Props) {
  const stacked = layout === 'stacked'
  return (
    <div className={`${stacked ? '' : 'flex items-center gap-2'} ${className}`}>
      <label htmlFor={id} className={stacked ? 'mb-1 block text-sm font-medium' : 'text-sm text-ink-muted'}>
        {label}
      </label>
      <select
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`rounded-control border border-border bg-surface px-3 py-2 text-sm aria-invalid:border-danger ${stacked ? 'w-full' : ''}`}
        {...rest}
      >
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
