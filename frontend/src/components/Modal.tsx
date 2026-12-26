import { useEffect, useRef, type ReactNode } from 'react'

interface Props {
  open: boolean
  busy?: boolean // Escape and the backdrop do nothing
  closeOnBackdrop?: boolean // off for forms: a click that ends outside must not drop what was typed
  wide?: boolean
  labelledBy: string
  describedBy: string
  onClose: () => void
  children: ReactNode
}

// A native modal <dialog>: the browser keeps focus inside, closes on Escape and gives focus back afterwards.
// Keep it mounted and switch `open`; unmounting an open dialog loses the focus.
export function Modal({ open, busy = false, closeOnBackdrop = true, wide = false, labelledBy, describedBy, onClose, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (open) ref.current?.showModal()
    else ref.current?.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      onCancel={(e) => busy && e.preventDefault()}
      onClose={onClose}
      onClick={(e) => closeOnBackdrop && e.target === e.currentTarget && !busy && onClose()} // the backdrop
      className={`m-auto w-full ${wide ? 'max-w-2xl' : 'max-w-md'} rounded-card bg-surface text-left text-ink shadow-card-hover transition duration-200 backdrop:bg-ink/40 open:starting:scale-95 open:starting:opacity-0 motion-reduce:transition-none max-sm:max-w-[calc(100%-2rem)]`}
    >
      {children}
    </dialog>
  )
}
