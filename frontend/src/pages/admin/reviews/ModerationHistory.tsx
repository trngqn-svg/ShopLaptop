import { ErrorState } from '../../../components/ErrorState'
import { LoadingState } from '../../../components/LoadingState'
import { useModerationHistory } from '../../../hooks/useReviews'
import { formatDate } from '../../../lib/format'

const ACTIONS = { Hidden: 'Hidden', Restored: 'Restored', RecheckRequested: 'Recheck requested' }

export function ModerationHistory({ reviewId }: { reviewId: number }) {
  const history = useModerationHistory(reviewId)

  if (history.isPending) return <LoadingState />
  if (history.isError) return <ErrorState title="We couldn’t load the history" message={history.error.message} onRetry={() => history.refetch()} retrying={history.isFetching} />
  if (history.data.items.length === 0) return <p className="text-sm text-ink-muted">No moderation yet.</p>
  return (
    <ol className="flex flex-col gap-2 border-l border-border pl-4 text-sm">
      {history.data.items.map((e) => (
        <li key={e.id} className="wrap-anywhere">
          <span className="font-medium">{ACTIONS[e.action]}</span> by {e.actorName}, <time dateTime={e.createdAt}>{formatDate(e.createdAt)}</time>
          {e.reason && <span className="text-ink-muted">: {e.reason}</span>}
        </li>
      ))}
    </ol>
  )
}
