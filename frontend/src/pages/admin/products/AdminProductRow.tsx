import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { deleteProduct } from '../../../api/products'
import { Button } from '../../../components/Button'
import { PriceTag } from '../../../components/PriceTag'
import { SaleBadge } from '../../../components/SaleBadge'
import type { ProductSummaryDto } from '../../../types/catalog'
import { StockEditor } from './StockEditor'

export function AdminProductRow({ product }: { product: ProductSummaryDto }) {
  const queryClient = useQueryClient()
  const hide = useMutation({
    mutationFn: () => deleteProduct(product.id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['products'] }),
  })
  return (
    <tr className="border-b border-border last:border-0">
      <td className="px-4 py-3">
        <Link to={`/admin/products/${product.id}`} className="font-medium text-primary hover:underline">{product.name}</Link>
        <p className="text-xs text-ink-muted">{product.sku} · {product.brand.name} · {product.category.name}</p>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <PriceTag value={product.finalPrice} regular={product.price} size="sm" />
          <SaleBadge percent={product.discountPercent} />
        </div>
      </td>
      <td className="px-4 py-3"><StockEditor key={product.stock} productId={product.id} stock={product.stock} /></td>
      <td className="px-4 py-3">
        <span className={product.isActive ? 'text-success' : 'text-ink-muted'}>{product.isActive ? 'Active' : 'Hidden'}</span>
      </td>
      <td className="px-4 py-3 text-right">
        {product.isActive && (
          <Button variant="dangerGhost" disabled={hide.isPending} onClick={() => confirm(`Hide "${product.name}" from the shop?`) && hide.mutate()}>
            Hide
          </Button>
        )}
      </td>
    </tr>
  )
}
