import { MessagesSquare, MousePointerClick, SearchX, Sparkles } from 'lucide-react'
import { formatCompact } from '../../../lib/format'
import type { AiInsightsDto, BudgetDto } from '../../../types/aiInsights'
import { DailyChart } from '../dashboard/DailyChart'
import { ProductListCard } from '../dashboard/ProductListCard'
import { StatCards } from '../StatCards'
import { BarListCard } from './BarListCard'
import { DemandSection } from './DemandSection'
import { MissedSearches } from './MissedSearches'

const answers = (n: number) => `${n} ${n === 1 ? 'answer' : 'answers'}`
const share = (part: number, whole: number) => (whole === 0 ? '–' : `${part} (${Math.round((part / whole) * 100)}%)`)

const budgetLabel = ({ upTo }: BudgetDto, below: number | null | undefined) => {
  if (upTo === null) return `Above ${formatCompact(below ?? 0)} ₫`
  return below ? `${formatCompact(below)} – ${formatCompact(upTo)} ₫` : `Up to ${formatCompact(upTo)} ₫`
}

export function InsightsContent({ insights }: { insights: AiInsightsDto }) {
  const { totals, daily, demand, budgets, noBudgetCount, latestMisses, topProducts } = insights
  return (
    <>
      <StatCards
        stats={[
          { label: 'Answers', value: totals.answers, icon: MessagesSquare, tone: 'bg-canvas text-ink-muted' },
          { label: 'Found Nothing', hint: 'of answers that searched', value: share(totals.answersWithoutMatch, totals.answersWithSearch), icon: SearchX, tone: 'bg-warning-soft text-warning' },
          { label: 'Laptops Suggested', value: totals.suggestions, icon: Sparkles, tone: 'bg-primary-soft text-primary' },
          { label: 'Chosen', hint: 'opened or added to cart', value: share(totals.clicks, totals.suggestions), icon: MousePointerClick, tone: 'bg-success-soft text-success' },
        ]}
      />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <DailyChart title="Answers per Day" unit="Answers" days={daily.map((d) => ({ date: d.date, value: d.answers }))} format={answers} emptyText="No answers in this period." />
        <BarListCard
          title="Budget"
          rows={budgets.map((b, i) => ({ label: budgetLabel(b, budgets[i - 1]?.upTo), count: b.answerCount }))}
          emptyText="Nobody named a maximum price yet."
          footnote={`${answers(noBudgetCount)} searched without a maximum price.`}
        />
      </div>
      <DemandSection demand={demand} />
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <MissedSearches searches={latestMisses} />
        <ProductListCard
          title="Most Suggested Laptops"
          products={topProducts.map((p) => ({
            ...p,
            detail: <>{p.suggestionCount} suggested<span className="block text-xs text-ink-muted">{p.clickCount} chosen</span></>,
          }))}
          emptyText="No laptop was suggested in this period."
        />
      </div>
    </>
  )
}
