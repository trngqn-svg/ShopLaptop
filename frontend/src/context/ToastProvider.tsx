import { useEffect, useState, type ReactNode } from 'react'
import { Toast } from '../components/Toast'
import { ToastContext } from './toastContext'

const VISIBLE_MS = 5000

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<{ message: string } | null>(null)

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), VISIBLE_MS)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <ToastContext value={(message) => setToast({ message })}>
      {children}
      <Toast message={toast?.message ?? null} onClose={() => setToast(null)} />
    </ToastContext>
  )
}
