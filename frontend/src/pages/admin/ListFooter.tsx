import { Pagination } from '../../components/Pagination'
import { SelectField } from '../../components/SelectField'
import { PAGE_SIZES } from '../../hooks/useListParams'

interface Props {
  page: number
  pageSize: number
  totalCount: number
  unit?: string // what is counted, e.g. "brands"
  onChange: (page: number) => void
  onPageSize?: (size: number) => void // leave out to keep the page size fixed
}

export function ListFooter({ page, pageSize, totalCount, unit = '', onChange, onPageSize }: Props) {
  const first = (page - 1) * pageSize + 1
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <p className="text-sm text-ink-muted tabular-nums">Showing {first}–{Math.min(page * pageSize, totalCount)} of {totalCount} {unit}</p>
      <div className="flex flex-wrap items-center gap-4">
        {onPageSize && (
          <SelectField id="page-size" label="Per page" options={PAGE_SIZES.map((n) => ({ value: String(n), label: String(n) }))} value={String(pageSize)} onChange={(e) => onPageSize(Number(e.target.value))} />
        )}
        <Pagination page={page} pageSize={pageSize} totalCount={totalCount} onChange={onChange} />
      </div>
    </div>
  )
}
