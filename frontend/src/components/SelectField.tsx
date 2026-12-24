import type { LucideIcon } from 'lucide-react'
import type { SelectHTMLAttributes } from 'react'

interface Props extends SelectHTMLAttributes<HTMLSelectElement> {
  id: string
  label: string
  options: { value: string; label: string; icon?: LucideIcon }[]
  // inline: label beside the select (toolbars); stacked: label above, like FormField (forms).
  layout?: 'inline' | 'stacked'
  error?: string
}

// A native <select>, so keyboard and phone pickers just work. index.css styles its open list where the browser
// supports it; elsewhere the list is the system one, without option icons.
export function SelectField({ id, label, options, layout = 'inline', error, className = '', ...rest }: Props) {
  const stacked = layout === 'stacked'
  const SelectedIcon = options.find((o) => o.value === rest.value)?.icon
  return (
    <div className={`${stacked ? '' : 'flex items-center gap-2'} ${className}`}>
      <label htmlFor={id} className={stacked ? 'mb-1 block text-sm font-medium' : 'text-sm text-ink-muted'}>
        {label}
      </label>
      <div className="relative">
        {SelectedIcon && (
          <SelectedIcon aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" />
        )}
        <select
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`cursor-pointer rounded-control border border-border bg-surface py-2 pr-3 text-sm outline-none focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/30 aria-invalid:border-danger ${SelectedIcon ? 'pl-9' : 'pl-3'} ${stacked ? 'w-full' : 'min-w-44'}`}
          {...rest}
        >
          {options.map(({ value, label: text, icon: Icon }) => (
            <option key={value} value={value}>
              {Icon && <Icon aria-hidden="true" className="size-4 shrink-0" />}
              {text}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1 text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
