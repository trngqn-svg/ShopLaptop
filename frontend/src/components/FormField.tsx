import { Eye, EyeOff } from 'lucide-react'
import { useState, type InputHTMLAttributes } from 'react'
import { fieldClass } from './fieldClass'
import { FieldError } from './FieldError'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  id: string
  label: string
  error?: string
  hint?: string
}

// A labelled text input. The id ties the label, hint and error to the input for screen readers.
// type="password" gets a show/hide button.
export function FormField({ label, error, hint, id, type, className = '', 'aria-describedby': extraDescription, ...rest }: Props) {
  const [revealed, setRevealed] = useState(false)
  const isPassword = type === 'password'
  const RevealIcon = revealed ? EyeOff : Eye
  const describedBy = [error && `${id}-error`, hint && !error && `${id}-hint`, extraDescription].filter(Boolean).join(' ') || undefined
  return (
    <div className={className}>
      <label htmlFor={id} className="mb-1 block text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={isPassword && revealed ? 'text' : type}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy}
          // Edge draws its own reveal button; ours replaces it.
          className={`${fieldClass} ${isPassword ? 'pr-11 [&::-ms-reveal]:hidden' : ''}`}
          {...rest}
        />
        {isPassword && (
          <button
            type="button"
            aria-label={`${revealed ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
            aria-controls={id}
            disabled={rest.disabled}
            onMouseDown={(e) => e.preventDefault()} // keep the cursor in the input
            onClick={() => setRevealed(!revealed)}
            className="absolute inset-y-0 right-0 flex w-11 cursor-pointer items-center justify-center rounded-control text-ink-muted transition-colors hover:text-ink disabled:cursor-not-allowed disabled:opacity-50"
          >
            <RevealIcon aria-hidden="true" className="size-4" />
          </button>
        )}
      </div>
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-xs text-ink-muted">
          {hint}
        </p>
      )}
      {error && <FieldError id={`${id}-error`}>{error}</FieldError>}
    </div>
  )
}
