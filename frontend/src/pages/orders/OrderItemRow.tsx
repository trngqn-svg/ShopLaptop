import { Link } from 'react-router'
import { PriceTag } from '../../components/PriceTag'
import { ProductImage } from '../../components/ProductImage'
import { useProductById } from '../../hooks/useProducts'
import { formatPrice, formatStorage } from '../../lib/format'
import type { OrderItemDto } from '../../types/orders'

// Name, price and quantity are what the order recorded. An order keeps no picture or specs, so those come from the
// product as it is today, and are left out when it is no longer sold.
// `admin`: links to the product's edit page and shows its SKU, also when it is hidden from the shop.
export function OrderItemRow({ item, admin = false }: { item: OrderItemDto; admin?: boolean }) {
  const { data } = useProductById(item.productId)
  const product = admin || data?.isActive ? data : undefined
  const url = product && (admin ? `/admin/products/${product.id}` : `/products/${product.slug}`)
  const image = <ProductImage src={product?.imageUrls[0] ?? null} alt="" className="aspect-4/3 w-full rounded-control" />

  return (
    <li className="grid grid-cols-[5rem_minmax(0,1fr)] items-start gap-x-4 gap-y-1 py-4 sm:grid-cols-[6rem_minmax(0,1fr)_auto]">
      {/* The name links to the same page, so keyboard and screen reader users get one link, not two. */}
      <div className="max-sm:row-span-2">{url ? <Link to={url} tabIndex={-1} aria-hidden="true">{image}</Link> : image}</div>
      <div className="flex min-w-0 flex-col items-start gap-1">
        {url ? (
          <Link to={url} className="rounded-control font-semibold break-words transition-colors duration-150 hover:text-primary">{item.productName}</Link>
        ) : (
          <span className="font-semibold break-words">{item.productName}</span>
        )}
        {admin && product && <p className="text-xs text-ink-muted">SKU: {product.sku}</p>}
        {product && <p className="text-sm text-ink-muted">{product.cpu} · {product.ramGb} GB RAM · {formatStorage(product.storageGb)} SSD</p>}
        <p className="text-sm text-ink-muted tabular-nums">{formatPrice(item.unitPrice)} × {item.quantity}</p>
      </div>
      <p className="text-right max-sm:col-start-2 max-sm:text-left">
        <span className="sr-only">Total </span>
        <PriceTag value={item.lineTotal} size="sm" />
      </p>
    </li>
  )
}
