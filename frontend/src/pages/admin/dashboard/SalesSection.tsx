import { Banknote, CircleX, ClipboardList, Hourglass } from 'lucide-react'
import { OrderStatusBadge } from '../../../components/OrderStatusBadge'
import { SelectField } from '../../../components/SelectField'
import { formatDay, formatPrice } from '../../../lib/format'
import { ORDER_STATUSES } from '../../../lib/orderStatus'
import type { DashboardDays, SalesDto } from '../../../types/dashboard'
import { SectionCard } from '../SectionCard'
import { StatCards } from '../StatCards'
import { DailyChart } from './DailyChart'
import { ProductListCard } from './ProductListCard'

interface Props {
  sales: SalesDto
  days: DashboardDays
  busy: boolean // another period is loading
  onDaysChange: (days: string) => void
}

const PERIODS = [7, 30, 90].map((n) => ({ value: String(n), label: `Last ${n} days` }))

export function SalesSection({ sales, days, busy, onDaysChange }: Props) {
  const { daily, ordersByStatus } = sales
  const placed = daily.reduce((sum, d) => sum + d.orderCount, 0)
  return (
    <section aria-labelledby="sales-heading" className="flex flex-col gap-4">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="sales-heading" className="text-lg font-semibold">Sales</h2>
          <p className="text-sm text-ink-muted">{formatDay(sales.from)} – {formatDay(sales.to)}. Revenue is delivered orders, on the day they were placed.</p>
        </div>
        <SelectField id="dashboard-days" label="Period" options={PERIODS} value={String(days)} onChange={(e) => onDaysChange(e.target.value)} />
      </div>
      <div aria-busy={busy} className={`flex flex-col gap-4 transition-opacity duration-150 ${busy ? 'opacity-50' : ''}`}>
        <StatCards
          stats={[
            { label: 'Revenue', value: formatPrice(sales.revenue), icon: Banknote, tone: 'bg-success-soft text-success' },
            { label: 'Expected', hint: 'not delivered yet', value: formatPrice(sales.expectedRevenue), icon: Hourglass, tone: 'bg-primary-soft text-primary' },
            { label: 'Orders Placed', value: placed, icon: ClipboardList, tone: 'bg-canvas text-ink-muted' },
            { label: 'Cancelled Orders', value: ordersByStatus.Cancelled, icon: CircleX, tone: 'bg-danger-soft text-danger' },
          ]}
        />
        <div className="grid items-start gap-4 lg:grid-cols-2">
          <DailyChart title="Revenue per Day" unit="Revenue" days={daily.map((d) => ({ date: d.date, value: d.revenue }))} format={formatPrice} emptyText="No order from this period has been delivered yet." />
          <DailyChart title="Orders per Day" unit="Orders" days={daily.map((d) => ({ date: d.date, value: d.orderCount }))} format={(n) => `${n} ${n === 1 ? 'order' : 'orders'}`} emptyText="No orders in this period." />
          <ProductListCard title="Best Sellers" products={sales.topProducts.map((p) => ({ ...p, detail: `${p.unitsSold} sold` }))} emptyText="Nothing sold in this period." />
          <SectionCard title="Orders by Status">
            <ul className="-my-3 divide-y divide-border text-sm">
              {ORDER_STATUSES.map((status) => (
                <li key={status} className="flex items-center justify-between py-3"><OrderStatusBadge status={status} /><span className="font-medium tabular-nums">{ordersByStatus[status]}</span></li>
              ))}
            </ul>
          </SectionCard>
        </div>
      </div>
    </section>
  )
}
