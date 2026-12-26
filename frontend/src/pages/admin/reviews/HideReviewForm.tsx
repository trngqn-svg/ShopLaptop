import { useState, type FormEvent } from 'react'
import { setReviewVisibility } from '../../../api/reviews'
import { Button } from '../../../components/Button'
import { TextAreaField } from '../../../components/TextAreaField'
import { useAdminMutation } from '../../../hooks/useAdminMutation'
import { errorMessage, fieldErrors } from '../../../lib/problem'
import type { ModeratedReviewDto } from '../../../types/reviews'
import { REVIEW_REFRESH } from './reviewRefresh'

interface Props {
  review: ModeratedReviewDto
  onBusyChange: (busy: boolean) => void
  onClose: () => void
}

// Hides a review, or answers "still hidden" to a recheck request. The API wants a reason both times.
export function HideReviewForm({ review, onBusyChange, onClose }: Props) {
  const [keeping] = useState(review.isHidden) // the refreshed list changes it before the dialog closes
  const [reason, setReason] = useState('')
  const hide = useAdminMutation({
    send: (text: string) => setReviewVisibility(review.id, true, text),
    refresh: REVIEW_REFRESH,
    done: () => (keeping ? 'The review stays hidden' : 'The review is hidden'),
  })
  const error = hide.error ? (fieldErrors(hide.error).reason ?? errorMessage(hide.error)) : undefined

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!reason.trim() || hide.isPending) return
    onBusyChange(true)
    hide.mutate(reason, { onSuccess: onClose, onSettled: () => onBusyChange(false) })
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <TextAreaField id="hide-reason" label="Reason" rows={3} required maxLength={500} readOnly={hide.isPending} hint="The author will see this." value={reason} error={error} onChange={(e) => setReason(e.target.value)} />
      <div className="flex justify-end gap-3">
        <Button variant="secondary" disabled={hide.isPending} onClick={onClose}>Cancel</Button>
        <Button type="submit" variant="danger" loading={hide.isPending} disabled={!reason.trim()}>{hide.isPending ? 'Saving…' : keeping ? 'Keep hidden' : 'Hide review'}</Button>
      </div>
    </form>
  )
}
