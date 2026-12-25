import { Heart } from 'lucide-react'
import { useLocation, useNavigate } from 'react-router'
import { useAuth } from '../hooks/useAuth'
import { useFavorite } from '../hooks/useFavorites'
import { errorMessage } from '../lib/problem'

interface Props {
  product: { id: number; name: string }
}

// Heart toggle. Guests go to the login page and come back here.
export function FavoriteButton({ product }: Props) {
  const { user, status } = useAuth()
  const { saved, error, toggle } = useFavorite(product.id)
  const navigate = useNavigate()
  const { pathname, search } = useLocation()

  return (
    <div className="relative">
      <button
        type="button"
        aria-pressed={saved}
        aria-label={`Favorite: ${product.name}`}
        disabled={status === 'restoring'}
        onClick={() => (user ? toggle() : navigate(`/login?next=${encodeURIComponent(pathname + search)}`))}
        className={`cursor-pointer rounded-full bg-surface p-2 shadow-card transition-colors hover:text-danger ${saved ? 'text-danger' : 'text-ink-muted'}`}
      >
        <Heart aria-hidden="true" className={`size-5 ${saved ? 'fill-current' : ''}`} />
      </button>
      {error && (
        <p role="alert" className="absolute right-0 top-full z-10 mt-1 w-48 rounded-control bg-danger-soft px-3 py-2 text-sm text-danger shadow-card">
          {errorMessage(error)}
        </p>
      )}
    </div>
  )
}
