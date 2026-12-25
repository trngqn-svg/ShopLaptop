import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router'
import { createProduct, getProduct, updateProduct } from '../../../api/products'
import { ErrorState } from '../../../components/ErrorState'
import { LoadingState } from '../../../components/LoadingState'
import { errorMessage, fieldErrors } from '../../../lib/problem'
import { ProductForm } from './ProductForm'
import { SaleForm } from './SaleForm'
import { toFormValues, toRequest, type ProductFormValues } from './productFormValues'

// /admin/products/new and /admin/products/:id
export function ProductFormPage() {
  const { id } = useParams()
  const isNew = id === undefined
  const productId = Number(id)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const product = useQuery({ queryKey: ['product', 'admin', productId], queryFn: ({ signal }) => getProduct(productId, signal), enabled: !isNew })
  const save = useMutation({
    mutationFn: (values: ProductFormValues) =>
      isNew ? createProduct(toRequest(values, true)) : updateProduct(productId, toRequest(values, false)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['product'] })
      navigate('/admin/products')
    },
  })

  if (!isNew && product.isPending) return <LoadingState />
  if (!isNew && product.isError) return <ErrorState title="We couldn’t load this product" message={product.error.message} onRetry={() => product.refetch()} retrying={product.isFetching} />

  const errors = fieldErrors(save.error)
  return (
    <section className="flex max-w-3xl flex-col gap-6">
      <Link to="/admin/products" className="text-sm text-primary">← All products</Link>
      <h1 className="text-2xl font-bold">{isNew ? 'New product' : `Edit ${product.data?.name}`}</h1>
      {save.error && Object.keys(errors).length === 0 && <ErrorState title={errorMessage(save.error)} />}
      <ProductForm initial={toFormValues(product.data)} isNew={isNew} errors={errors} busy={save.isPending} onSubmit={save.mutate} />
      {product.data?.sale && <SaleForm productId={productId} sale={product.data.sale} />}
    </section>
  )
}
