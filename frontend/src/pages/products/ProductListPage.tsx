import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { ErrorState } from '../../components/ErrorState'
import { LoadingState } from '../../components/LoadingState'
import { Pagination } from '../../components/Pagination'
import { ProductCard } from '../../components/ProductCard'
import { SelectField } from '../../components/SelectField'
import { useCatalogOptions } from '../../hooks/useCatalogOptions'
import { useProducts } from '../../hooks/useProducts'
import type { ProductSort } from '../../types/catalog'
import { FilterPanel } from './FilterPanel'
import { useProductFilters } from './useProductFilters'

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'name_asc', label: 'Name: A to Z' },
]

export function ProductListPage() {
  const { query, update, clear } = useProductFilters()
  const { brands, categories } = useCatalogOptions()
  const products = useProducts(query)

  return (
    <div className="grid gap-8 lg:grid-cols-[16rem_1fr]">
      {/* key: remount when the text filters in the URL change (Back, Clear) so the inputs show them */}
      <FilterPanel key={[query.q, query.cpu, query.minPrice, query.maxPrice].join('|')} query={query} brands={brands} categories={categories} onChange={update} onClear={clear} />
      <section aria-labelledby="products-heading" className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 id="products-heading" className="text-2xl font-bold">
              Laptops
            </h1>
            {products.data && <p className="text-sm text-ink-muted">{products.data.totalCount} products</p>}
          </div>
          <SelectField id="sort" label="Sort by" options={SORT_OPTIONS} value={query.sort} onChange={(e) => update({ sort: e.target.value as ProductSort })} />
        </div>

        {products.isPending ? (
          <LoadingState label="Loading laptops…" />
        ) : products.isError ? (
          <ErrorState message={products.error.message} onRetry={() => products.refetch()} />
        ) : products.data.items.length === 0 ? (
          <EmptyState
            title="No laptops match these filters"
            message="Try removing a filter or widening the price range."
            action={<Button variant="secondary" onClick={clear}>Clear all filters</Button>}
          />
        ) : (
          <>
            <ul className={`grid gap-6 sm:grid-cols-2 xl:grid-cols-3 ${products.isPlaceholderData ? 'opacity-60' : ''}`}>
              {products.data.items.map((product) => (
                <li key={product.id} className="flex">
                  <ProductCard product={product} />
                </li>
              ))}
            </ul>
            <Pagination page={products.data.page} pageSize={products.data.pageSize} totalCount={products.data.totalCount} onChange={(page) => update({ page })} />
          </>
        )}
      </section>
    </div>
  )
}
