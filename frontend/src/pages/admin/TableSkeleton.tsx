import { SkeletonBar } from '../../components/SkeletonBar'
import { DataTable, type Column } from './DataTable'

export function TableSkeleton({ columns, wide }: { columns: Column[]; wide?: boolean }) {
  return (
    <div role="status">
      <span className="sr-only">Loading…</span>
      <DataTable columns={columns} wide={wide}>
        {[1, 2, 3, 4, 5, 6].map((row) => (
          <tr key={row} aria-hidden="true" className="animate-pulse motion-reduce:animate-none">
            {columns.map((c) => <td key={c.label}><SkeletonBar className="h-6 w-full max-w-40" /></td>)}
          </tr>
        ))}
      </DataTable>
    </div>
  )
}
