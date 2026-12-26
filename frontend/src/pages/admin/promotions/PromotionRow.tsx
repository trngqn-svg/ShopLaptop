import { Pencil, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { deletePromotion } from '../../../api/promotions'
import { ActionMenu } from '../../../components/ActionMenu'
import { ConfirmDialog } from '../../../components/ConfirmDialog'
import { PriceTag } from '../../../components/PriceTag'
import { StatusBadge } from '../../../components/StatusBadge'
import { useAdminMutation } from '../../../hooks/useAdminMutation'
import { useToast } from '../../../hooks/useToast'
import { formatDate, formatPrice } from '../../../lib/format'
import type { PromotionDto } from '../../../types/promotions'
import { rowActionClass } from '../rowActionClass'
import { PROMOTION_STATUS } from './promotionStatus'

export function PromotionRow({ promotion: p, onEdit }: { promotion: PromotionDto; onEdit: () => void }) {
  const showToast = useToast()
  const [confirming, setConfirming] = useState(false)
  const failed = `We couldn’t delete ${p.code}`
  const destroy = useAdminMutation({ send: () => deletePromotion(p.id), refresh: ['promotions'], done: () => `${p.code} was deleted`, failed })
  const status = PROMOTION_STATUS[p.status]

  // The server refuses to delete a used code (docs/api/promotions.md, deletePromotion), so say it before asking.
  const askDelete = () => {
    if (p.usedCount === 0) setConfirming(true)
    else showToast({ tone: 'error', title: failed, detail: 'This code has been used. Turn it off instead.' })
  }

  return (
    <tr>
      <td className="font-semibold whitespace-nowrap">{p.code}</td>
      <td className="whitespace-nowrap">
        {p.type === 'Amount' ? <PriceTag value={p.value} size="sm" /> : <span className="text-base font-semibold tabular-nums">{p.value}%</span>}
        {p.maxDiscount !== null && <p className="text-xs text-ink-muted">up to {formatPrice(p.maxDiscount)}</p>}
      </td>
      <td className="whitespace-nowrap">{p.minSubtotal === null ? <span className="text-ink-muted">None</span> : <PriceTag value={p.minSubtotal} size="sm" />}</td>
      <td className="text-xs whitespace-nowrap text-ink-muted">
        {!p.startsAt && !p.endsAt && 'Always'}
        {p.startsAt && <p>From <time dateTime={p.startsAt}>{formatDate(p.startsAt)}</time></p>}
        {p.endsAt && <p>Until <time dateTime={p.endsAt}>{formatDate(p.endsAt)}</time></p>}
      </td>
      <td className="text-right whitespace-nowrap tabular-nums">{p.usedCount}{p.usageLimit !== null && ` / ${p.usageLimit}`}</td>
      <td><StatusBadge tone={status.tone}>{status.label}</StatusBadge></td>
      <td>
        <div className="flex items-center justify-end gap-1">
          <button type="button" aria-label={`Edit ${p.code}`} onClick={onEdit} className={rowActionClass}>
            <Pencil aria-hidden="true" className="size-4" />
            Edit
          </button>
          <ActionMenu label={`More actions for ${p.code}`} actions={[{ label: 'Delete Code', icon: Trash2, danger: true, onClick: askDelete }]} />
        </div>
        <ConfirmDialog
          open={confirming}
          busy={destroy.isPending}
          title={`Delete ${p.code}?`}
          text="Customers can no longer use this code. This can’t be undone."
          confirmLabel="Delete code"
          busyLabel="Deleting…"
          onConfirm={() => destroy.mutate(undefined, { onSettled: () => setConfirming(false) })}
          onClose={() => setConfirming(false)}
        />
      </td>
    </tr>
  )
}
