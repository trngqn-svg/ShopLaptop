import { createContext } from 'react'

// Shows a short success message. Errors belong next to what failed, not in a toast.
export const ToastContext = createContext<((message: string) => void) | null>(null)
