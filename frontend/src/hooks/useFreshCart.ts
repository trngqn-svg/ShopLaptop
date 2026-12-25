import { useQueries } from '@tanstack/react-query'
import { useEffect } from 'react'
import { getProduct } from '../api/products'
import { useCart } from './useCart'

// The cart lives in localStorage, so its prices can be days old and a sale may have started or ended since.
// Re-reads every product when a page that shows cart totals opens. A product that fails to load keeps its old values;
// checkout reports it.
export function useFreshCart() {
  const cart = useCart()
  const { sync } = cart
  const products = useQueries({
    queries: cart.lines.map((l) => ({
      queryKey: ['product', 'cart', l.productId],
      queryFn: ({ signal }: { signal: AbortSignal }) => getProduct(l.productId, signal),
      staleTime: 0,
    })),
    combine: (results) => results.flatMap((r) => r.data ?? []),
  })

  useEffect(() => sync(products), [sync, products])
  return cart
}
