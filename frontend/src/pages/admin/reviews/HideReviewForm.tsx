import { useState, type FormEvent } from 'react'
import { setReviewVisibility } from '../../../api/reviews'
import { Button } from '../../../components/Button'
import { TextAreaField } from '../../../components/TextAreaField'
import { useReviewMutation } from '../../../hooks/useReviews'
import { useToast } from '../../../hooks/useToast'
import { errorMessage, fieldErrors } from '../../../lib/problem'

export function HideReviewForm({ reviewId, onClose }: { reviewId: number; onClose: () => void }) {
  const [reason, setReason] = useState('')
  const showToast = useToast()
  const hide = useReviewMutation((text: string) => setReviewVisibility(reviewId, true, text), () => {
    showToast({ title: 'The review is hidden' })
    onClose()
  })
  const error = hide.error ? (fieldErrors(hide.error).reason ?? errorMessage(hide.error)) : undefined

  const submit = (e: FormEvent) => {
    e.preventDefault()
    hide.mutate(reason)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-3" noValidate>
      <TextAreaField id={`hide-${reviewId}`} label="Reason" rows={2} autoFocus maxLength={500} hint="The author will see this." value={reason} error={error} onChange={(e) => setReason(e.target.value)} />
      <div className="flex gap-3">
        <Button type="submit" variant="danger" loading={hide.isPending}>{hide.isPending ? 'Hiding…' : 'Hide review'}</Button>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
      </div>
    </form>
  )
}
