import { useEffect, useState, type ReactNode } from 'react'
import { Toast } from '../components/Toast'
import { ToastContext, type ToastContent } from './toastContext'

const VISIBLE_MS = 5000

// Must be inside the router: a toast can hold a link.
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastContent | null>(null)
  const [held, setHeld] = useState(false)

  useEffect(() => {
    if (!toast || held) return
    const timer = setTimeout(() => setToast(null), VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [toast, held])

  const show = (next: ToastContent | null) => {
    setToast(next)
    setHeld(false) // a toast that closes under the pointer never reports that the pointer left
  }

  return (
    <ToastContext value={show}>
      {children}
      <Toast toast={toast} onClose={() => show(null)} onHold={setHeld} />
    </ToastContext>
  )
}
