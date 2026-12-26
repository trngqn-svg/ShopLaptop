import type { PromotionDto } from '../../../types/promotions'
import { DataTable, type Column } from '../DataTable'
import { TableSkeleton } from '../TableSkeleton'
import { PromotionRow } from './PromotionRow'

const COLUMNS: Column[] = [
  { label: 'Code' },
  { label: 'Discount' },
  { label: 'Minimum Order' },
  { label: 'Valid' },
  { label: 'Used', align: 'right' },
  { label: 'Status' },
  { label: 'Actions', align: 'right' },
]

interface Props {
  promotions?: PromotionDto[]
  busy?: boolean
  onEdit?: (promotion: PromotionDto) => void
}

export function PromotionsTable({ promotions, busy, onEdit }: Props) {
  if (!promotions) return <TableSkeleton columns={COLUMNS} wide />
  return (
    <DataTable columns={COLUMNS} wide busy={busy}>
      {promotions.map((p) => <PromotionRow key={p.id} promotion={p} onEdit={() => onEdit?.(p)} />)}
    </DataTable>
  )
}
