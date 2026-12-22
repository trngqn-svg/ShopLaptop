import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getProductBySlug, getProducts } from '../api/products'
import type { ProductQuery } from '../types/catalog'

export function useProducts(query: ProductQuery) {
  return useQuery({
    queryKey: ['products', query],
    queryFn: ({ signal }) => getProducts(query, signal),
    placeholderData: keepPreviousData, // keep the old page on screen while the next one loads
  })
}

export function useProduct(slug: string) {
  return useQuery({ queryKey: ['product', slug], queryFn: ({ signal }) => getProductBySlug(slug, signal) })
}
