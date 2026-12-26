import { StatusBadge } from '../../../components/StatusBadge'
import { formatStorage } from '../../../lib/format'
import type { DemandDto } from '../../../types/aiInsights'
import { BarListCard } from './BarListCard'

const asWritten = (value: string) => value

const KINDS: { key: keyof DemandDto; title: string; format: (value: string) => string }[] = [
  { key: 'brands', title: 'Brands', format: asWritten },
  { key: 'categories', title: 'Categories', format: asWritten },
  { key: 'cpus', title: 'CPUs', format: asWritten },
  { key: 'gpus', title: 'GPUs', format: asWritten },
  { key: 'ramGb', title: 'RAM', format: (value) => `${value} GB` },
  { key: 'storageGb', title: 'Storage', format: (value) => formatStorage(Number(value)) },
]

export function DemandSection({ demand }: { demand: DemandDto }) {
  return (
    <section aria-labelledby="demand-heading" className="flex flex-col gap-4">
      <div>
        <h2 id="demand-heading" className="text-lg font-semibold">What Visitors Look For</h2>
        <p className="text-sm text-ink-muted">Number of answers that searched for each value. “Not sold” means no active product has it.</p>
      </div>
      <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
        {KINDS.map(({ key, title, format }) => (
          <BarListCard
            key={key}
            title={title}
            rows={demand[key].map((v) => ({
              label: format(v.value),
              count: v.answerCount,
              note: (
                <>
                  {!v.inShop && <StatusBadge tone="warning">Not sold</StatusBadge>}
                  {v.noMatchCount > 0 && <span className="text-xs font-normal text-ink-muted">{v.noMatchCount} found nothing</span>}
                </>
              ),
            }))}
            emptyText="Nobody asked for this yet."
          />
        ))}
      </div>
    </section>
  )
}
