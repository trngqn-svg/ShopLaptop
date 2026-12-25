import { useState, type FormEvent } from 'react'
import { saveMyReview } from '../../../api/reviews'
import { Button } from '../../../components/Button'
import { ErrorState } from '../../../components/ErrorState'
import { TextAreaField } from '../../../components/TextAreaField'
import { useReviewMutation } from '../../../hooks/useReviews'
import { errorMessage, fieldErrors } from '../../../lib/problem'
import type { ReviewDto, SaveReviewRequest } from '../../../types/reviews'
import { StarInput } from './StarInput'

interface Props {
  productId: number
  review: ReviewDto | null
  onDone: () => void
  onCancel?: () => void
}

export function ReviewForm({ productId, review, onDone, onCancel }: Props) {
  const [rating, setRating] = useState(review?.rating ?? 0)
  const [comment, setComment] = useState(review?.comment ?? '')
  const save = useReviewMutation((body: SaveReviewRequest) => saveMyReview(productId, body), onDone)
  const errors = fieldErrors(save.error)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    save.mutate({ rating, comment: comment.trim() || null })
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-card bg-surface p-6 shadow-card" noValidate>
      <h3 className="text-lg font-semibold">{review ? 'Edit your review' : 'Write a review'}</h3>
      {save.error && Object.keys(errors).length === 0 && <ErrorState title={errorMessage(save.error)} />}
      <StarInput value={rating} onChange={setRating} error={errors.rating} />
      <TextAreaField id="review-comment" label="Comment (optional)" maxLength={1000} hint="Your name is shown with your review." value={comment} error={errors.comment} onChange={(e) => setComment(e.target.value)} />
      <div className="flex gap-3">
        <Button type="submit" disabled={rating === 0 || save.isPending}>{save.isPending ? 'Saving…' : review ? 'Save changes' : 'Post review'}</Button>
        {onCancel && <Button variant="secondary" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  )
}
