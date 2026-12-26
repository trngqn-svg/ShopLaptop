import { CircleCheck, TriangleAlert } from 'lucide-react'
import { useId } from 'react'
import { Button } from './Button'
import { Modal } from './Modal'

interface Props {
  open: boolean
  busy?: boolean
  tone?: 'danger' | 'primary'
  title: string
  text: string // what happens if they go on
  confirmLabel: string
  busyLabel?: string
  cancelLabel?: string
  onConfirm: () => void
  onClose: () => void
}

export function ConfirmDialog({ open, busy = false, tone = 'danger', title, text, confirmLabel, busyLabel = confirmLabel, cancelLabel = 'Cancel', onConfirm, onClose }: Props) {
  const id = useId()
  const Icon = tone === 'danger' ? TriangleAlert : CircleCheck
  return (
    <Modal open={open} busy={busy} labelledBy={`${id}-title`} describedBy={`${id}-text`} onClose={onClose}>
      <div className="flex flex-col items-center gap-2 p-6 text-center">
        <span className={`mb-2 inline-flex rounded-full p-3 ${tone === 'danger' ? 'bg-danger-soft text-danger' : 'bg-primary-soft text-primary'}`}>
          <Icon aria-hidden="true" className="size-6" />
        </span>
        <h2 id={`${id}-title`} className="text-lg font-semibold wrap-anywhere">{title}</h2>
        <p id={`${id}-text`} className="text-sm text-ink-muted">{text}</p>
        <div className="mt-4 flex w-full gap-3 *:flex-1 max-sm:flex-col">
          <Button variant="secondary" disabled={busy} onClick={onClose}>{cancelLabel}</Button>
          <Button variant={tone} loading={busy} onClick={onConfirm}>{busy ? busyLabel : confirmLabel}</Button>
        </div>
      </div>
    </Modal>
  )
}
