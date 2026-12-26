import { Laptop, Plus, SearchX } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '../../../components/Button'
import { buttonClass } from '../../../components/buttonClass'
import { EmptyState } from '../../../components/EmptyState'
import { ErrorState } from '../../../components/ErrorState'
import { FilterTabs } from '../../../components/FilterTabs'
import { errorMessage } from '../../../lib/problem'
import { AdminPageHeader } from '../AdminPageHeader'
import { DataTable, type Column } from '../DataTable'
import { ListFooter } from '../ListFooter'
import { TableSkeleton } from '../TableSkeleton'
import { AdminProductRow } from './AdminProductRow'
import { ProductFilters } from './ProductFilters'
import { ProductStats } from './ProductStats'
import { PAGE_SIZES, useAdminProducts } from './useAdminProducts'

const COLUMNS: Column[] = [{ label: 'Product' }, { label: 'Price' }, { label: 'Stock' }, { label: 'Status' }, { label: 'Actions', align: 'right' }]

export function AdminProductsPage() {
  const list = useAdminProducts()
  const { products } = list
  const addLink = (
    <Link to="/admin/products/new" className={buttonClass('primary')}>
      <Plus aria-hidden="true" className="size-4" />
      Add product
    </Link>
  )

  const table = () => {
    if (products.isPending) return <TableSkeleton columns={COLUMNS} />
    if (!products.data)
      return <ErrorState title="We couldn’t load the products" message={errorMessage(products.error)} onRetry={() => products.refetch()} retrying={products.isFetching} />
    if (list.totalCount === 0)
      return list.isFiltered ? (
        <EmptyState icon={SearchX} title="No products match" message="Try another search or remove a filter." action={<Button variant="secondary" onClick={list.clear}>Clear filters</Button>} />
      ) : (
        <EmptyState icon={Laptop} title="No products yet" message="Add the first laptop to start selling." action={addLink} />
      )
    return (
      <>
        <DataTable columns={COLUMNS}>
          {list.rows.map((p) => <AdminProductRow key={p.id} product={p} />)}
        </DataTable>
        <ListFooter
          page={list.page}
          pageSize={list.pageSize}
          totalCount={list.totalCount}
          onChange={(page) => list.set({ page: String(page) })}
          pageSizes={PAGE_SIZES}
          onPageSize={(size) => list.set({ pageSize: String(size) })}
        />
      </>
    )
  }

  return (
    <section className="flex flex-col gap-6">
      <AdminPageHeader title="Products" description="Manage your laptops, their prices, stock and visibility in the shop." action={addLink} />
      <ProductStats counts={products.data && list.counts} />
      <div className="flex flex-col gap-4">
        <FilterTabs label="Product groups" tabs={list.tabs} />
        <ProductFilters filters={list.filters} onChange={list.set} />
        {table()}
      </div>
    </section>
  )
}
