import { useId, useState } from 'react'
import { setReviewVisibility } from '../../../api/reviews'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { Modal } from '../../../components/Modal'
import { useAdminMutation } from '../../../hooks/useAdminMutation'
import type { ModeratedReviewDto } from '../../../types/reviews'
import { HideReviewForm } from './HideReviewForm'
import { ReviewDetails } from './ReviewDetails'
import { REVIEW_REFRESH } from './reviewRefresh'

export type ReviewAction = 'hide' | 'restore'

interface Props {
  viewed?: ModeratedReviewDto // open in the details window
  target?: ModeratedReviewDto // about to be moderated, possibly from the details window
  action: ReviewAction | null
  thumbnailOf: (productId: number) => string | null
  onAct: (action: ReviewAction, reviewId: number) => void
  onCloseAction: () => void
  onCloseDetails: () => void
}

// They belong to the page, not to a row: after moderation the row can leave the open tab.
export function ReviewDialogs({ viewed, target, action, thumbnailOf, onAct, onCloseAction, onCloseDetails }: Props) {
  const id = useId()
  const [hiding, setHiding] = useState(false)
  const restore = useAdminMutation({
    send: (reviewId: number) => setReviewVisibility(reviewId, false, null),
    refresh: REVIEW_REFRESH,
    done: () => 'The review is public again',
    failed: 'We couldn’t restore the review',
  })

  return (
    <>
      <Modal wide open={!!viewed} labelledBy={`${id}-details`} describedBy={`${id}-comment`} onClose={onCloseDetails}>
        {viewed && (
          <ReviewDetails
            review={viewed}
            thumbnailUrl={thumbnailOf(viewed.productId)}
            titleId={`${id}-details`}
            textId={`${id}-comment`}
            onHide={() => onAct('hide', viewed.id)}
            onRestore={() => onAct('restore', viewed.id)}
            onClose={onCloseDetails}
          />
        )}
      </Modal>
      <Modal open={action === 'hide' && !!target} busy={hiding} closeOnBackdrop={false} labelledBy={`${id}-hide`} describedBy={`${id}-hide-text`} onClose={onCloseAction}>
        {action === 'hide' && target && (
          <div className="flex flex-col gap-4 p-6">
            <div>
              <h2 id={`${id}-hide`} className="text-lg font-semibold">{target.recheckRequestedAt ? 'Keep this review hidden?' : 'Hide this review?'}</h2>
              <p id={`${id}-hide-text`} className="text-sm text-ink-muted">
                {target.recheckRequestedAt ? 'This closes the recheck request and replaces the old reason.' : 'Customers will no longer see it, and it stops counting towards the product’s rating.'}
              </p>
            </div>
            <HideReviewForm review={target} onBusyChange={setHiding} onClose={onCloseAction} />
          </div>
        )}
      </Modal>
      <ConfirmDialog
        open={action === 'restore' && !!target}
        busy={restore.isPending}
        tone="primary"
        title="Restore this review?"
        text="Everyone can read it again, and it counts towards the product’s rating."
        confirmLabel="Restore review"
        busyLabel="Restoring…"
        onConfirm={() => target && restore.mutate(target.id, { onSettled: onCloseAction })}
        onClose={onCloseAction}
      />
    </>
  )
}
