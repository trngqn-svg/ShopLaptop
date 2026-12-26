import { MessagesSquare } from 'lucide-react'
import { EmptyState } from '../../../components/EmptyState'
import { ErrorState } from '../../../components/ErrorState'
import { SkeletonBar } from '../../../components/SkeletonBar'
import { useAiInsights } from '../../../hooks/useAiInsights'
import { usePeriod } from '../../../hooks/usePeriod'
import { formatDay } from '../../../lib/format'
import { errorMessage } from '../../../lib/problem'
import { AdminPageHeader } from '../AdminPageHeader'
import { PeriodSelect } from '../PeriodSelect'
import { InsightsContent } from './InsightsContent'

export function AiInsightsPage() {
  const { days, setDays } = usePeriod()
  const insights = useAiInsights(days)

  const content = () => {
    if (insights.isPending)
      return (
        <div role="status" className="flex animate-pulse flex-col gap-6 motion-reduce:animate-none">
          <span className="sr-only">Loading…</span>
          <SkeletonBar className="h-16 w-full" />
          <SkeletonBar className="h-72 w-full" />
          <SkeletonBar className="h-72 w-full" />
        </div>
      )
    if (!insights.data)
      return <ErrorState title="We couldn’t load the insights" message={errorMessage(insights.error)} onRetry={() => insights.refetch()} retrying={insights.isFetching} />
    const busy = insights.isPlaceholderData
    return (
      <div aria-busy={busy} className={`flex flex-col gap-6 transition-opacity duration-150 ${busy ? 'opacity-50' : ''}`}>
        {insights.data.totals.answers === 0 ? (
          <EmptyState neutral icon={MessagesSquare} title="No answers in this period." message="Numbers show up here once visitors ask the shopping assistant. Questions from admins are not recorded." />
        ) : (
          <InsightsContent insights={insights.data} />
        )}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader title="AI Insights" description="What visitors ask the shopping assistant for. Messages and visitors are never recorded." />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <p className="text-sm text-ink-muted">{insights.data && `${formatDay(insights.data.from)} – ${formatDay(insights.data.to)}`}</p>
        <PeriodSelect days={days} onChange={setDays} />
      </div>
      {content()}
    </div>
  )
}
