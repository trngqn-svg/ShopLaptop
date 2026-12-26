import { useState, type FormEvent } from 'react'
import { Link } from 'react-router'
import { Button } from '../../../components/Button'
import { buttonClass } from '../../../components/buttonClass'
import { EmptyState } from '../../../components/EmptyState'
import { ErrorState } from '../../../components/ErrorState'
import { FormField } from '../../../components/FormField'
import { LoadingState } from '../../../components/LoadingState'
import { Pagination } from '../../../components/Pagination'
import { useProducts } from '../../../hooks/useProducts'
import { AdminProductRow } from './AdminProductRow'

export function AdminProductsPage() {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState({ q: '', page: 1 })
  const products = useProducts({ q: query.q || undefined, page: query.page, pageSize: 20, includeInactive: true, sort: 'name_asc' })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setQuery({ q: search.trim(), page: 1 })
  }

  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Products</h1>
        <Link to="/admin/products/new" className={buttonClass('primary')}>New product</Link>
      </div>
      <form onSubmit={submit} className="flex max-w-md items-end gap-3">
        <FormField id="admin-q" label="Search by name or SKU" type="search" className="flex-1" maxLength={100} value={search} onChange={(e) => setSearch(e.target.value)} />
        <Button type="submit" variant="secondary">Search</Button>
      </form>
      {products.isPending ? (
        <LoadingState />
      ) : products.isError ? (
        <ErrorState title="We couldn’t load the products" message={products.error.message} onRetry={() => products.refetch()} retrying={products.isFetching} />
      ) : products.data.items.length === 0 ? (
        <EmptyState title="No products found" />
      ) : (
        <>
          <div className="relative overflow-x-auto rounded-card bg-surface shadow-card">
            <table className="w-full text-sm">
              <thead className="border-b border-border text-left text-ink-muted">
                <tr>
                  <th className="px-4 py-3 font-medium">Product</th>
                  <th className="px-4 py-3 font-medium">Price</th>
                  <th className="px-4 py-3 font-medium">Stock</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody>
                {products.data.items.map((p) => <AdminProductRow key={p.id} product={p} />)}
              </tbody>
            </table>
          </div>
          <Pagination page={products.data.page} pageSize={products.data.pageSize} totalCount={products.data.totalCount} onChange={(page) => setQuery({ ...query, page })} />
        </>
      )}
    </section>
  )
}
