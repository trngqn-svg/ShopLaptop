import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getAllProducts, getProduct, getProductBySlug, getProducts } from '../api/products'
import type { ProductQuery } from '../types/catalog'

export function useProducts(query: ProductQuery) {
  return useQuery({
    queryKey: ['products', query],
    queryFn: ({ signal }) => getProducts(query, signal),
    placeholderData: keepPreviousData, // keep the old page on screen while the next one loads
  })
}

// Admin: the whole catalogue, hidden products included.
export function useAllProducts() {
  return useQuery({ queryKey: ['products', 'admin'], queryFn: ({ signal }) => getAllProducts(signal) })
}

// For places that only know the id, such as an order. A product that is no longer sold answers 404.
export function useProductById(id: number) {
  return useQuery({ queryKey: ['product', 'id', id], queryFn: ({ signal }) => getProduct(id, signal), staleTime: 5 * 60_000 })
}

export function useProduct(slug: string) {
  return useQuery({ queryKey: ['product', slug], queryFn: ({ signal }) => getProductBySlug(slug, signal) })
}
