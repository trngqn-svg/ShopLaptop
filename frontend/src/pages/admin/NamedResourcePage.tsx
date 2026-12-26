import { useQuery } from '@tanstack/react-query'
import { Plus, SearchX } from 'lucide-react'
import { useId, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { ErrorState } from '../../components/ErrorState'
import { Modal } from '../../components/Modal'
import { SearchField } from '../../components/SearchField'
import { SelectField } from '../../components/SelectField'
import { useAllProducts } from '../../hooks/useProducts'
import { errorMessage } from '../../lib/problem'
import type { BrandDto, ProductSummaryDto } from '../../types/catalog'
import type { PagedResult } from '../../types/common'
import { AdminPageHeader } from './AdminPageHeader'
import { DataTable, type Column } from './DataTable'
import { ListFooter } from './ListFooter'
import { NamedItemForm } from './NamedItemForm'
import { NamedItemRow } from './NamedItemRow'
import { TableSkeleton } from './TableSkeleton'

interface Props {
  title: string // "Brands"
  label: string // "Brand"
  queryKey: 'brands' | 'categories'
  productFilter: 'brandId' | 'categoryId' // the Products page filter
  idOf: (product: ProductSummaryDto) => number
  list: (signal?: AbortSignal) => Promise<PagedResult<BrandDto>>
  create: (name: string) => Promise<BrandDto>
  update: (id: number, name: string) => Promise<BrandDto>
  remove: (id: number) => Promise<void>
}

const PAGE_SIZE = 20
const SORT_OPTIONS = [
  { value: '', label: 'Name: A to Z' },
  { value: 'name_desc', label: 'Name: Z to A' },
]

// Brands and categories share one contract shape, so they share one admin page.
// The API returns the whole list (at most 100), so search, sort and paging happen here. They live in the URL, so Back keeps them.
export function NamedResourcePage({ title, label, queryKey, productFilter, idOf, list, create, update, remove }: Props) {
  const noun = label.toLowerCase()
  const plural = title.toLowerCase()
  const id = useId()
  const [params, setParams] = useSearchParams()
  const items = useQuery({ queryKey: [queryKey], queryFn: ({ signal }) => list(signal) })
  const products = useAllProducts()
  const [dialog, setDialog] = useState<{ item?: BrandDto } | null>(null)
  const [saving, setSaving] = useState(false)

  const q = params.get('q') ?? ''
  const sort = params.get('sort') === 'name_desc' ? 'name_desc' : ''
  const set = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries({ page: '', ...changes })) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    setParams(next, { replace: 'q' in changes })
  }

  const all = items.data?.items ?? []
  const refresh = [queryKey, 'products', 'product'] // products show brand and category names
  const columns: Column[] = [{ label, className: 'w-2/5' }, { label: 'Slug', className: 'w-1/4' }, { label: 'Products' }, { label: 'Actions', align: 'right' }]
  const addButton = (
    <Button onClick={() => setDialog({})}>
      <Plus aria-hidden="true" className="size-4" />
      Add {noun}
    </Button>
  )

  const table = () => {
    if (items.isPending) return <TableSkeleton columns={columns} />
    if (!items.data)
      return <ErrorState title={`We couldn’t load the ${plural}`} message={errorMessage(items.error)} onRetry={() => items.refetch()} retrying={items.isFetching} />
    if (all.length === 0) return <EmptyState title={`No ${plural} yet`} message={`Add the first ${noun} to group your laptops.`} action={addButton} />
    const matches = all.filter((item) => item.name.toLowerCase().includes(q.trim().toLowerCase()))
    if (matches.length === 0)
      return <EmptyState icon={SearchX} title={`No ${plural} match “${q}”`} message="Check the spelling or try a shorter name." action={<Button variant="secondary" onClick={() => set({ q: '' })}>Clear search</Button>} />

    const sorted = matches.toSorted((a, b) => a.name.localeCompare(b.name) * (sort ? -1 : 1))
    const page = Math.min(Math.max(1, Math.floor(Number(params.get('page'))) || 1), Math.ceil(sorted.length / PAGE_SIZE))
    return (
      <>
        <DataTable columns={columns}>
          {sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE).map((item) => (
            <NamedItemRow
              key={item.id}
              item={item}
              noun={noun}
              productCount={products.data?.filter((p) => idOf(p) === item.id).length}
              productsUrl={`/admin/products?${productFilter}=${item.id}`}
              refresh={refresh}
              remove={remove}
              onEdit={() => setDialog({ item })}
            />
          ))}
        </DataTable>
        <ListFooter page={page} pageSize={PAGE_SIZE} totalCount={sorted.length} unit={sorted.length === 1 ? noun : plural} onChange={(n) => set({ page: String(n) })} />
      </>
    )
  }

  const editing = dialog?.item
  return (
    <section className="flex flex-col gap-6">
      <AdminPageHeader title={title} description={`Manage laptop ${plural} in your product catalog.`} action={addButton} />
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <SearchField id={`search-${queryKey}`} label={`Search ${plural}`} value={q} onSearch={(text) => set({ q: text })} />
          <SelectField id={`sort-${queryKey}`} label="Sort by" options={SORT_OPTIONS} value={sort} onChange={(e) => set({ sort: e.target.value })} />
        </div>
        {table()}
      </div>
      <Modal open={dialog !== null} busy={saving} closeOnBackdrop={false} labelledBy={`${id}-title`} describedBy={`${id}-text`} onClose={() => setDialog(null)}>
        {dialog && (
          <div className="flex flex-col gap-5 p-6">
            <div>
              <h2 id={`${id}-title`} className="text-lg font-semibold wrap-anywhere">{editing ? `Edit ${editing.name}` : `Add ${noun}`}</h2>
              <p id={`${id}-text`} className="text-sm text-ink-muted">
                {editing ? 'The new name shows on every product that uses it.' : `You can choose the new ${noun} when you add or edit a product.`}
              </p>
            </div>
            <NamedItemForm
              item={editing}
              others={all.filter((item) => item.id !== editing?.id)}
              noun={noun}
              label={label}
              refresh={refresh}
              save={(name) => (editing ? update(editing.id, name) : create(name))}
              onBusyChange={setSaving}
              onClose={() => setDialog(null)}
            />
          </div>
        )}
      </Modal>
    </section>
  )
}
