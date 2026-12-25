import { ArrowDownAZ, ArrowDownWideNarrow, ArrowUpNarrowWide, BadgePercent, Sparkles } from 'lucide-react'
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
import { CategoryTabs } from './CategoryTabs'
import { FilterPanel } from './FilterPanel'
import { useProductFilters } from './useProductFilters'

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest', icon: Sparkles },
  { value: 'discount_desc', label: 'Sale: biggest discount', icon: BadgePercent },
  { value: 'price_asc', label: 'Price: low to high', icon: ArrowUpNarrowWide },
  { value: 'price_desc', label: 'Price: high to low', icon: ArrowDownWideNarrow },
  { value: 'name_asc', label: 'Name: A to Z', icon: ArrowDownAZ },
]

export function ProductListPage() {
  const { query, update, clearFilters, reset } = useProductFilters()
  const { brands, categories, retryFailed } = useCatalogOptions()
  const products = useProducts(query)

  const retry = () => {
    products.refetch()
    retryFailed() // brands and categories usually failed for the same reason
  }

  return (
    <div className="grid gap-8 lg:grid-cols-[16rem_1fr]">
      <FilterPanel query={query} brands={brands} onChange={update} onClear={clearFilters} resultCount={products.data?.totalCount} />
      <section aria-labelledby="products-heading" className="flex flex-col gap-6">
        <div className="flex flex-col gap-4">
          <h1 id="products-heading" className="text-2xl font-bold">
            Laptops
          </h1>
          <CategoryTabs categories={categories} selected={query.categoryId ?? []} onChange={(categoryId) => update({ categoryId })} />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-ink-muted">{products.data && `${products.data.totalCount} products`}</p>
          <SelectField id="sort" label="Sort by" options={SORT_OPTIONS} value={query.sort} onChange={(e) => update({ sort: e.target.value as ProductSort })} />
        </div>

        {products.isPending ? (
          <LoadingState label="Loading laptops…" />
        ) : products.isError ? (
          <ErrorState title="We couldn’t load the laptops" message={products.error.message} onRetry={retry} retrying={products.isFetching} />
        ) : products.data.items.length === 0 ? (
          <EmptyState
            title={query.q ? `No laptops found for “${query.q}”` : 'No laptops match these filters'}
            message={query.q ? 'Check the spelling, or remove a filter if you have any applied.' : 'Try another category, removing a filter or widening the price range.'}
            action={<Button variant="secondary" onClick={reset}>Show all laptops</Button>}
          />
        ) : (
          <>
            {/* The old list dims only if the new one takes over 150ms, so fast responses do not flicker. New cards fade in. */}
            <ul
              aria-busy={products.isPlaceholderData}
              className={`grid gap-6 transition-opacity duration-200 sm:grid-cols-2 xl:grid-cols-3 ${products.isPlaceholderData ? 'opacity-60 delay-150' : ''}`}
            >
              {products.data.items.map((product) => (
                <li key={product.id} className="flex transition-opacity duration-300 starting:opacity-0">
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
