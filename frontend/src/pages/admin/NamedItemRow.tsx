import { Laptop, Pencil, Trash2, type LucideIcon } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import { ActionMenu } from '../../components/ActionMenu'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { useAdminMutation } from '../../hooks/useAdminMutation'
import { useToast } from '../../hooks/useToast'
import type { BrandDto } from '../../types/catalog'
import { rowActionClass } from './rowActionClass'

interface Props {
  item: BrandDto // BrandDto and CategoryDto have the same shape
  noun: string
  icon?: LucideIcon // the same for every row; without it, the first letter of the name
  productCount: number | undefined // undefined while unknown
  productsUrl: string
  refresh: string[]
  remove: (id: number) => Promise<void>
  onEdit: () => void
}

export function NamedItemRow({ item, noun, icon: Icon, productCount, productsUrl, refresh, remove, onEdit }: Props) {
  const { id, name, slug } = item
  const showToast = useToast()
  const [confirming, setConfirming] = useState(false)
  const destroy = useAdminMutation({ send: () => remove(id), refresh, done: () => `${name} was deleted`, failed: `We couldn’t delete ${name}` })
  const products = `${productCount} ${productCount === 1 ? 'product' : 'products'}`

  // The server refuses to delete one that products use (docs/api/brands.md, deleteBrand), so say it before asking.
  const askDelete = () => {
    if (!productCount) return setConfirming(true)
    showToast({
      tone: 'error',
      title: `${name} can’t be deleted`,
      detail: `${products} still ${productCount === 1 ? 'uses' : 'use'} it. Change their ${noun} first.`,
      link: { to: productsUrl, label: 'View products' },
    })
  }

  return (
    <tr>
      <td>
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="inline-flex size-8 shrink-0 items-center justify-center rounded-control border border-border bg-canvas text-sm font-semibold text-ink-muted uppercase">{Icon ? <Icon className="size-4.5" /> : [...name][0]}</span>
          <span className="font-medium wrap-anywhere">{name}</span>
        </div>
      </td>
      <td className="text-xs wrap-anywhere text-ink-muted">{slug}</td>
      <td className="tabular-nums">
        {productCount ? (
          <Link to={productsUrl} aria-label={`${products} of ${name}`} className="rounded-control font-medium text-primary hover:underline">{productCount}</Link>
        ) : (
          <span className="text-ink-muted">{productCount ?? '–'}</span>
        )}
      </td>
      <td>
        <div className="flex items-center justify-end gap-1">
          <button type="button" aria-label={`Edit ${name}`} onClick={onEdit} className={rowActionClass}>
            <Pencil aria-hidden="true" className="size-4" />
            Edit
          </button>
          <ActionMenu
            label={`More actions for ${name}`}
            actions={[
              { label: 'View Products', icon: Laptop, to: productsUrl },
              { label: `Delete ${noun[0].toUpperCase()}${noun.slice(1)}`, icon: Trash2, danger: true, onClick: askDelete },
            ]}
          />
        </div>
        <ConfirmDialog
          open={confirming}
          busy={destroy.isPending}
          title={`Delete ${name}?`}
          text={`The ${noun} disappears from the shop’s filters and from the product form. This can’t be undone.`}
          confirmLabel={`Delete ${noun}`}
          busyLabel="Deleting…"
          onConfirm={() => destroy.mutate(undefined, { onSettled: () => setConfirming(false) })}
          onClose={() => setConfirming(false)}
        />
      </td>
    </tr>
  )
}
