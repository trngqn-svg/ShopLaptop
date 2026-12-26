import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { ProductImage } from '../../../components/ProductImage'
import { SectionCard } from '../SectionCard'

interface Props {
  title: string
  products: { productId: number; name: string; thumbnailUrl: string | null; detail: ReactNode }[]
  emptyText: string
}

// A short list of products, each leading to its edit page.
export function ProductListCard({ title, products, emptyText }: Props) {
  return (
    <SectionCard title={title}>
      {products.length === 0 ? (
        <p className="text-sm text-ink-muted">{emptyText}</p>
      ) : (
        <ul className="-my-3 divide-y divide-border text-sm">
          {products.map((p) => (
            <li key={p.productId} className="flex items-center gap-3 py-3">
              <ProductImage thumbnail src={p.thumbnailUrl} alt="" className="size-10 shrink-0 rounded-control" />
              <Link to={`/admin/products/${p.productId}`} className="min-w-0 flex-1 rounded-control font-medium wrap-anywhere transition-colors duration-150 hover:text-primary">{p.name}</Link>
              <div className="shrink-0 text-right tabular-nums">{p.detail}</div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  )
}
