import type { FormEvent } from 'react'
import { Button } from '../../components/Button'
import { FormField } from '../../components/FormField'
import { formatPrice } from '../../lib/format'
import { PROMOTION_FIELD, type usePromotionCode } from './usePromotionCode'

interface Props {
  promotion: ReturnType<typeof usePromotionCode>
  disabled: boolean // the order is being placed
}

// One field and one button, which turns from Apply into Remove, so the keyboard focus stays on it.
export function PromotionCodeForm({ promotion, disabled }: Props) {
  const { text, applied, isChecking, error } = promotion
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (disabled || isChecking) return
    if (applied) promotion.clear()
    else promotion.apply()
  }

  return (
    <form onSubmit={submit} noValidate className="border-t border-border pt-4">
      <div className="flex items-start gap-2">
        <FormField id={PROMOTION_FIELD} label="Discount code" autoComplete="off" autoCapitalize="characters" spellCheck={false} maxLength={30} readOnly={disabled || !!applied} value={text} error={error} onChange={(e) => promotion.change(e.target.value)} className="min-w-0 flex-1" />
        {/* Level with the input: the label is one line of text-sm plus its margin. */}
        <Button type="submit" variant="secondary" loading={isChecking} disabled={disabled || !text.trim()} className="mt-6">
          {isChecking ? 'Checking…' : applied ? 'Remove' : 'Apply'}
        </Button>
      </div>
      <p role="status" className="mt-1 text-xs font-medium text-success">{applied && `${applied.code} is applied. You save ${formatPrice(applied.discount)}.`}</p>
    </form>
  )
}
