import { CircleCheck, TriangleAlert, X } from 'lucide-react'
import { Link, useLocation } from 'react-router'
import type { ToastContent } from '../context/toastContext'
import { useAuth } from '../hooks/useAuth'

interface Props {
  toast: ToastContent | null
  onClose: () => void
  onHold: (held: boolean) => void // true while the pointer or keyboard focus is on the toast
}

// The status region is always in the page, so screen readers announce a toast when it appears.
// Sits under the sticky header (and the admin bar), so it never covers the cart count.
// Admin pages have their main button up there, so there it sits at the bottom.
export function Toast({ toast, onClose, onHold }: Props) {
  const { isAdmin } = useAuth()
  const inAdminArea = /^\/admin(\/|$)/.test(useLocation().pathname)
  const place = inAdminArea ? 'bottom-6' : isAdmin ? 'top-42 sm:top-30' : 'top-32 sm:top-20'
  const failed = toast?.tone === 'error'
  const Icon = failed ? TriangleAlert : CircleCheck
  return (
    <div role="status" className={`pointer-events-none fixed inset-x-4 z-30 flex justify-end sm:right-6 sm:left-auto ${place}`}>
      {toast && (
        <div
          onMouseEnter={() => onHold(true)}
          onMouseLeave={() => onHold(false)}
          onFocus={() => onHold(true)}
          onBlur={() => onHold(false)}
          className="pointer-events-auto flex w-full items-start gap-3 rounded-card border border-border bg-surface px-4 py-3 text-sm shadow-card-hover transition duration-200 starting:-translate-y-2 starting:opacity-0 motion-reduce:transition-none sm:w-80"
        >
          <Icon aria-hidden="true" className={`size-5 shrink-0 ${failed ? 'text-danger' : 'text-success'}`} />
          <div className="min-w-0 flex-1">
            <p className="font-medium">{toast.title}</p>
            {toast.detail && <p className="mt-0.5 line-clamp-2 break-words text-ink-muted">{toast.detail}</p>}
            {toast.link && (
              <Link to={toast.link.to} onClick={onClose} className="mt-1 inline-block rounded-control font-medium text-primary underline-offset-2 hover:underline">
                {toast.link.label}
              </Link>
            )}
            {toast.action && (
              <button type="button" onClick={() => { onClose(); toast.action!.onClick() }} className="mt-1 cursor-pointer rounded-control font-medium text-primary underline-offset-2 hover:underline">
                {toast.action.label}
              </button>
            )}
          </div>
          <button type="button" aria-label="Dismiss" onClick={onClose} className="cursor-pointer rounded-control p-1 text-ink-muted transition-colors hover:text-ink">
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>
      )}
    </div>
  )
}
