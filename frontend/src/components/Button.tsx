import { LoaderCircle } from 'lucide-react'
import type { ButtonHTMLAttributes } from 'react'
import { buttonClass, type ButtonVariant } from './buttonClass'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  // Shows a spinner and ignores clicks, Enter-to-submit included. Unlike disabled, it keeps keyboard focus.
  loading?: boolean
}

export function Button({ variant = 'primary', className = '', type = 'button', loading = false, onClick, children, ...rest }: Props) {
  return (
    <button
      type={type}
      className={`${buttonClass(variant)} ${className}`}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      onClick={loading ? (e) => e.preventDefault() : onClick}
      {...rest}
    >
      {loading && <LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />}
      {children}
    </button>
  )
}
