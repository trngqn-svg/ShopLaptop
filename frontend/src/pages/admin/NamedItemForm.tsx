import { useState, type ChangeEvent, type FormEvent } from 'react'
import { Button } from '../../components/Button'
import { FormField } from '../../components/FormField'
import { useAdminMutation } from '../../hooks/useAdminMutation'
import { errorMessage, fieldErrors } from '../../lib/problem'
import { slugify } from '../../lib/slug'
import type { BrandDto } from '../../types/catalog'

interface Props {
  item?: BrandDto // the one to edit; without it a new one is created
  others: BrandDto[] // the names and slugs already taken
  noun: string
  label: string // "Brand"
  refresh: string[]
  save: (name: string) => Promise<BrandDto>
  onBusyChange: (busy: boolean) => void
  onClose: () => void
}

export function NamedItemForm({ item, others, noun, label, refresh, save, onBusyChange, onClose }: Props) {
  const [name, setName] = useState(item?.name ?? '')
  const [edited, setEdited] = useState(false)
  const text = name.trim()
  const slug = slugify(text)
  const mutation = useAdminMutation({ send: save, refresh, done: (saved) => `${saved.name} was ${item ? 'saved' : 'added'}` })

  // Shown only until it is sent: after a save, the refreshed list holds this very name.
  const taken = others.find((o) => o.name.toLowerCase() === text.toLowerCase() || o.slug === slug)
  const problem = !text ? `Enter the ${noun} name.` : !slug ? 'Use at least one letter or number.' : taken ? `The ${noun} “${taken.name}” already uses this name or slug.` : undefined
  const refused = mutation.error ? (fieldErrors(mutation.error).name ?? errorMessage(mutation.error)) : undefined

  const change = (e: ChangeEvent<HTMLInputElement>) => {
    setName(e.target.value)
    setEdited(true)
    mutation.reset() // the server's answer was about the old name
  }
  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (problem || text === item?.name || mutation.isPending) return
    onBusyChange(true)
    mutation.mutate(text, { onSuccess: onClose, onSettled: () => onBusyChange(false) })
  }

  return (
    <form onSubmit={submit} noValidate className="flex flex-col gap-4">
      <FormField id={`${noun}-name`} label={`${label} name`} autoComplete="off" maxLength={100} required readOnly={mutation.isPending} value={name} error={(edited && mutation.isIdle ? problem : undefined) ?? refused} onChange={change} />
      <FormField id={`${noun}-slug`} label="Slug" hint="Made from the name automatically. Used in web addresses." disabled value={slug} />
      <div className="mt-2 flex justify-end gap-3">
        <Button variant="secondary" disabled={mutation.isPending} onClick={onClose}>Cancel</Button>
        <Button type="submit" loading={mutation.isPending} disabled={mutation.isIdle && (!!problem || text === item?.name)}>
          {mutation.isPending ? 'Saving…' : item ? 'Save changes' : `Add ${noun}`}
        </Button>
      </div>
    </form>
  )
}
