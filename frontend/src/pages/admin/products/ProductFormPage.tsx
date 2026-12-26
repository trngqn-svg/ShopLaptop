import { PackageX } from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { ApiError } from '../../../api/client'
import { getProduct } from '../../../api/products'
import { buttonClass } from '../../../components/buttonClass'
import { EmptyState } from '../../../components/EmptyState'
import { ErrorState } from '../../../components/ErrorState'
import { LoadingState } from '../../../components/LoadingState'
import { errorMessage } from '../../../lib/problem'
import { ProductEditor } from './ProductEditor'

// /admin/products/new and /admin/products/:id
export function ProductFormPage() {
  const { id } = useParams()
  const productId = Number(id)
  const product = useQuery({
    queryKey: ['product', 'admin', productId],
    queryFn: ({ signal }) => getProduct(productId, signal),
    enabled: Number.isInteger(productId),
    gcTime: 0, // always start editing from the server's current values
  })

  if (id === undefined) return <ProductEditor key="new" />
  if (product.data) return <ProductEditor key={productId} product={product.data} />
  if (!Number.isInteger(productId) || (product.error instanceof ApiError && product.error.status === 404))
    return <EmptyState neutral icon={PackageX} title="Product not found" action={<Link to="/admin/products" className={buttonClass('secondary')}>Back to products</Link>} />
  if (product.isError)
    return <ErrorState title="We couldn’t load this product" message={errorMessage(product.error)} onRetry={() => product.refetch()} retrying={product.isFetching} />
  return <LoadingState />
}
