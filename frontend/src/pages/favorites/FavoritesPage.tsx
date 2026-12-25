import { Link } from 'react-router'
import { buttonClass } from '../../components/buttonClass'
import { EmptyState } from '../../components/EmptyState'
import { ErrorState } from '../../components/ErrorState'
import { LoadingState } from '../../components/LoadingState'
import { ProductCard } from '../../components/ProductCard'
import { useFavorites } from '../../hooks/useFavorites'

export function FavoritesPage() {
  const favorites = useFavorites()

  return (
    <section aria-labelledby="favorites-heading" className="flex flex-col gap-6">
      <h1 id="favorites-heading" className="text-2xl font-bold">Favorites</h1>
      {favorites.isPending ? (
        <LoadingState label="Loading your favorites…" />
      ) : favorites.isError ? (
        <ErrorState title="We couldn’t load your favorites" message={favorites.error.message} onRetry={() => favorites.refetch()} retrying={favorites.isFetching} />
      ) : favorites.data.items.length === 0 ? (
        <EmptyState
          title="No favorites yet"
          message="Tap the heart on a laptop to save it here."
          action={<Link to="/" className={buttonClass('secondary')}>Browse laptops</Link>}
        />
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {favorites.data.items.map((product) => (
            <li key={product.id} className="flex"><ProductCard product={product} /></li>
          ))}
        </ul>
      )}
    </section>
  )
}
