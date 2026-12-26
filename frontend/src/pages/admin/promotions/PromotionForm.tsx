import { createPromotion, updatePromotion } from '../../../api/promotions'
import { Button } from '../../../components/Button'
import { ErrorState } from '../../../components/ErrorState'
import { FormField } from '../../../components/FormField'
import { SelectField } from '../../../components/SelectField'
import { useAdminMutation } from '../../../hooks/useAdminMutation'
import { useForm } from '../../../hooks/useForm'
import { errorMessage } from '../../../lib/problem'
import type { PromotionDto } from '../../../types/promotions'
import { toFormValues, toRequest, type PromotionFormValues } from './promotionFormValues'

const TYPES = [
  { value: 'Percent', label: 'Percentage' },
  { value: 'Amount', label: 'Fixed amount' },
]
const SWITCH = [
  { value: 'true', label: 'On' },
  { value: 'false', label: 'Off' },
]

// The server checks the other rules and answers per field.
const validate = (v: PromotionFormValues) => ({
  code: v.code.trim() ? undefined : 'Enter a code.',
  value: v.value ? undefined : 'Enter the discount.',
})

interface Props {
  promotion?: PromotionDto // the one to edit; without it a new one is created
  onBusyChange: (busy: boolean) => void
  onClose: () => void
}

export function PromotionForm({ promotion, onBusyChange, onClose }: Props) {
  const save = useAdminMutation({
    send: (v: PromotionFormValues) => (promotion ? updatePromotion(promotion.id, toRequest(v)) : createPromotion(toRequest(v))),
    refresh: ['promotions'],
    done: (saved) => `${saved.code} was ${promotion ? 'saved' : 'added'}`,
  })
  const { values, field, failure, busy, form } = useForm({
    initial: toFormValues(promotion),
    validate,
    send: async (v) => {
      onBusyChange(true)
      try {
        await save.mutateAsync(v)
      } finally {
        onBusyChange(false)
      }
      onClose()
    },
  })
  const isPercent = values.type !== 'Amount'
  const money = { type: 'number', min: 1, step: 1, required: false } as const

  return (
    <form {...form} className="flex flex-col gap-4">
      {failure !== null && <ErrorState compact title="We couldn’t save the code" message={errorMessage(failure)} />}
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField id="p-code" label="Code" autoComplete="off" spellCheck={false} maxLength={20} disabled={!!promotion} hint={promotion ? 'A code can’t be renamed.' : '3–20 letters, digits or -.'} {...field('code')} />
        <SelectField id="p-active" label="Status" layout="stacked" options={SWITCH} {...field('isActive')} />
        <SelectField id="p-type" label="Type" layout="stacked" options={TYPES} {...field('type')} />
        <FormField id="p-value" label={isPercent ? 'Discount (%)' : 'Discount (VND)'} {...field('value')} type="number" min={1} max={isPercent ? 100 : undefined} step={1} />
        {isPercent && <FormField id="p-max" label="Maximum discount (VND, optional)" {...field('maxDiscount')} {...money} />}
        <FormField id="p-min" label="Minimum order (VND, optional)" {...field('minSubtotal')} {...money} />
        <FormField id="p-limit" label="Total uses (optional)" hint="Each customer can use a code once." {...field('usageLimit')} {...money} />
        <FormField id="p-start" label="Starts (optional)" hint="Your local time. Empty = starts now." {...field('startsAt')} type="datetime-local" required={false} className="sm:col-start-1" />
        <FormField id="p-end" label="Ends (optional)" hint="Empty = until you turn it off." {...field('endsAt')} type="datetime-local" required={false} />
      </div>
      <div className="mt-2 flex justify-end gap-3">
        <Button variant="secondary" disabled={busy} onClick={onClose}>Cancel</Button>
        <Button type="submit" loading={busy}>{busy ? 'Saving…' : promotion ? 'Save changes' : 'Add code'}</Button>
      </div>
    </form>
  )
}
