import { Eye, EyeOff, PackageOpen, Pencil, Store } from 'lucide-react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { deleteProduct, getProduct, updateProduct } from '../../../api/products'
import { ActionMenu } from '../../../components/ActionMenu'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { PriceTag } from '../../../components/PriceTag'
import { ProductImage } from '../../../components/ProductImage'
import { SaleBadge } from '../../../components/SaleBadge'
import { StatusBadge } from '../../../components/StatusBadge'
import { useAdminMutation } from '../../../hooks/useAdminMutation'
import type { ProductSummaryDto } from '../../../types/catalog'
import { toFormValues, toRequest } from './productFormValues'
import { rowActionClass } from '../rowActionClass'
import { StockEditor } from './StockEditor'

const REFRESH = ['products', 'product', 'favorites']

export function AdminProductRow({ product }: { product: ProductSummaryDto }) {
  const { id, name } = product
  const { search } = useLocation()
  const [editingStock, setEditingStock] = useState(false)
  const [confirmingHide, setConfirmingHide] = useState(false)

  const hide = useAdminMutation({ send: () => deleteProduct(id), refresh: REFRESH, done: () => `${name} is now hidden`, failed: 'We couldn’t hide the product' })
  // The API shows a product again through a full update, so send its current details back.
  const show = useAdminMutation({
    send: async () => updateProduct(id, { ...toRequest(toFormValues(await getProduct(id)), false), isActive: true }),
    refresh: REFRESH,
    done: () => `${name} is back in the shop`,
    failed: 'We couldn’t show the product',
  })

  const editLink = { to: `/admin/products/${id}`, state: { listSearch: search } }
  return (
    <tr>
      <td>
        <div className="flex items-center gap-3">
          <ProductImage src={product.thumbnailUrl} alt="" className="size-12 shrink-0 overflow-hidden rounded-control text-center leading-tight" />
          <div className="min-w-0">
            <Link {...editLink} className="font-medium transition-colors duration-150 hover:text-primary">{name}</Link>
            <p className="text-xs text-ink-muted">{product.sku} · {product.brand.name} · {product.category.name}</p>
          </div>
        </div>
      </td>
      <td>
        <div className="flex items-center gap-2">
          <PriceTag value={product.finalPrice} regular={product.price} size="sm" />
          <SaleBadge percent={product.discountPercent} />
        </div>
      </td>
      <td><StockEditor productId={id} name={name} stock={product.stock} editing={editingStock} onEditingChange={setEditingStock} /></td>
      <td><StatusBadge tone={product.isActive ? 'success' : 'neutral'}>{product.isActive ? 'Active' : 'Hidden'}</StatusBadge></td>
      <td>
        <div className="flex items-center justify-end gap-1">
          <Link {...editLink} aria-label={`Edit ${name}`} className={rowActionClass}>
            <Pencil aria-hidden="true" className="size-4" />
            Edit
          </Link>
          <ActionMenu
            label={`More actions for ${name}`}
            actions={[
              { label: 'View in Store', icon: Store, to: `/products/${product.slug}` },
              { label: 'Update Stock', icon: PackageOpen, onClick: () => setEditingStock(true) },
              product.isActive
                ? { label: 'Hide Product', icon: EyeOff, danger: true, onClick: () => setConfirmingHide(true) }
                : { label: 'Show Product', icon: Eye, disabled: show.isPending, onClick: () => show.mutate() },
            ]}
          />
        </div>
        <ConfirmDialog
          open={confirmingHide}
          busy={hide.isPending}
          title={`Hide ${name}?`}
          text="Customers will no longer find or order it, and it leaves their favorites until you show it again. Orders already placed stay the same."
          confirmLabel="Hide product"
          busyLabel="Hiding…"
          onConfirm={() => hide.mutate(undefined, { onSettled: () => setConfirmingHide(false) })}
          onClose={() => setConfirmingHide(false)}
        />
      </td>
    </tr>
  )
}
