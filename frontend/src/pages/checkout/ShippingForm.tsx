import { useState, type FormEvent } from 'react'
import { Button } from '../../components/Button'
import { FormField } from '../../components/FormField'
import type { ShippingInfo } from './useCheckout'

interface Props {
  defaultName: string
  defaultPhone: string
  errors: Partial<Record<keyof ShippingInfo, string>>
  busy: boolean
  waiting: boolean // the total is still being worked out
  onSubmit: (shipping: ShippingInfo) => void
}

export function ShippingForm({ defaultName, defaultPhone, errors, busy, waiting, onSubmit }: Props) {
  const [form, setForm] = useState<ShippingInfo>({ shippingName: defaultName, shippingPhone: defaultPhone, shippingAddress: '' })
  const set = (key: keyof ShippingInfo) => (e: { target: { value: string } }) => setForm({ ...form, [key]: e.target.value })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    onSubmit(form)
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 rounded-card bg-surface p-6 shadow-card" noValidate>
      <h2 className="text-lg font-semibold">Shipping details</h2>
      <FormField id="ship-name" label="Full name" autoComplete="name" required maxLength={200} value={form.shippingName} error={errors.shippingName} onChange={set('shippingName')} />
      <FormField id="ship-phone" label="Phone" type="tel" autoComplete="tel" required value={form.shippingPhone} error={errors.shippingPhone} hint="9–15 digits, spaces and dashes are fine." onChange={set('shippingPhone')} />
      <FormField id="ship-address" label="Address" autoComplete="street-address" required maxLength={500} value={form.shippingAddress} error={errors.shippingAddress} onChange={set('shippingAddress')} />
      <p className="text-sm text-ink-muted">Payment: cash on delivery.</p>
      {/* Disabled while posting so a double click cannot place two orders (orders.md, decision 7). */}
      <Button type="submit" disabled={busy || waiting}>{busy ? 'Placing order…' : 'Place order'}</Button>
    </form>
  )
}
