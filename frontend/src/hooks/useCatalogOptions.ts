import { useQuery } from '@tanstack/react-query'
import { getBrands } from '../api/brands'
import { getCategories } from '../api/categories'

// Brands and categories change rarely, so they stay fresh for 5 minutes.
export function useCatalogOptions() {
  const brands = useQuery({ queryKey: ['brands'], queryFn: ({ signal }) => getBrands(signal), staleTime: 300_000 })
  const categories = useQuery({
    queryKey: ['categories'],
    queryFn: ({ signal }) => getCategories(signal),
    staleTime: 300_000,
  })
  const retryFailed = () => [brands, categories].forEach((query) => query.isError && query.refetch())

  return { brands: brands.data?.items ?? [], categories: categories.data?.items ?? [], retryFailed }
}
