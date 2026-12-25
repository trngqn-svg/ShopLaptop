import { useQueries, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { ApiError } from '../api/client'
import { getProduct } from '../api/products'
import { useCart } from './useCart'

export const cartProductKey = (productId: number) => ['product', 'cart', productId]

// The cart lives in localStorage, so its prices can be days old and a sale may have started or ended since.
// Re-reads every product when a page that shows cart totals opens. A product that fails to load keeps its old values.
export function useFreshCart() {
  const cart = useCart()
  const { sync } = cart
  const queryClient = useQueryClient()
  const { products, ...state } = useQueries({
    queries: cart.lines.map((l) => ({
      queryKey: cartProductKey(l.productId),
      queryFn: ({ signal }: { signal: AbortSignal }) => getProduct(l.productId, signal),
      staleTime: 0,
      networkMode: 'always' as const, // offline must show an error, not load forever
    })),
    combine: (results) => {
      const isGone = (error: unknown) => error instanceof ApiError && error.status === 404
      return {
        products: results.flatMap((r) => r.data ?? []),
        // No longer sold. An Admin still gets inactive products, so check the flag too.
        goneIds: cart.lines.filter((_, i) => isGone(results[i]?.error) || results[i]?.data?.isActive === false).map((l) => l.productId),
        isLoading: results.some((r) => r.isPending),
        isError: results.some((r) => r.isError && !isGone(r.error)),
        isFetching: results.some((r) => r.isFetching),
      }
    },
  })

  useEffect(() => sync(products), [sync, products])
  return { ...cart, ...state, refresh: () => queryClient.refetchQueries({ queryKey: ['product', 'cart'], type: 'active' }) }
}
