import { SelectField } from '../../components/SelectField'
import { PERIODS } from '../../hooks/usePeriod'
import type { PeriodDays } from '../../types/common'

const OPTIONS = PERIODS.map((n) => ({ value: String(n), label: `Last ${n} days` }))

export function PeriodSelect({ days, onChange }: { days: PeriodDays; onChange: (days: string) => void }) {
  return <SelectField id="period" label="Period" options={OPTIONS} value={String(days)} onChange={(e) => onChange(e.target.value)} />
}
