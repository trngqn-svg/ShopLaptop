import { createContext } from 'react'

export interface ToastContent {
  title: string
  detail?: string
  link?: { to: string; label: string }
  action?: { label: string; onClick: () => void }
  tone?: 'success' | 'error'
}

// Shows a short notice for a few seconds. Form errors belong next to the form; use the error tone only where
// the thing that failed has no room for a message, such as a product card.
export const ToastContext = createContext<((toast: ToastContent) => void) | null>(null)
