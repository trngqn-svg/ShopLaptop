import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState, type FormEvent } from 'react'
import { Button } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { ErrorState } from '../../components/ErrorState'
import { FormField } from '../../components/FormField'
import { LoadingState } from '../../components/LoadingState'
import { errorMessage, fieldErrors } from '../../lib/problem'
import type { BrandDto } from '../../types/catalog'
import type { PagedResult } from '../../types/common'
import { NamedItemRow } from './NamedItemRow'

interface Props {
  title: string
  noun: string
  queryKey: 'brands' | 'categories'
  list: (signal?: AbortSignal) => Promise<PagedResult<BrandDto>>
  create: (name: string) => Promise<unknown>
  update: (id: number, name: string) => Promise<unknown>
  remove: (id: number) => Promise<unknown>
}

// Brands and categories share one contract shape, so they share one admin page.
export function NamedResourcePage({ title, noun, queryKey, list, create, update, remove }: Props) {
  const queryClient = useQueryClient()
  const items = useQuery({ queryKey: [queryKey], queryFn: ({ signal }) => list(signal) })
  const [name, setName] = useState('')
  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: [queryKey] })
    queryClient.invalidateQueries({ queryKey: ['products'] }) // product cards show brand/category names
  }
  const add = useMutation({ mutationFn: create, onSuccess: () => { setName(''); refresh() } })
  const change = useMutation({
    mutationFn: (action: { id: number; name?: string }) => (action.name === undefined ? remove(action.id) : update(action.id, action.name)),
    onSuccess: refresh,
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    add.mutate(name)
  }
  const addErrors = fieldErrors(add.error)

  return (
    <section className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-bold">{title}</h1>
      <form onSubmit={submit} className="flex items-end gap-3 rounded-card bg-surface p-5 shadow-card" noValidate>
        <FormField id={`new-${noun}`} label={`New ${noun}`} className="flex-1" maxLength={100} value={name} error={addErrors.name ?? (add.error && !addErrors.name ? errorMessage(add.error) : undefined)} onChange={(e) => setName(e.target.value)} />
        <Button type="submit" disabled={add.isPending}>Add</Button>
      </form>
      {change.error && <ErrorState title={errorMessage(change.error)} message={fieldErrors(change.error).name} />}
      {items.isPending ? (
        <LoadingState />
      ) : items.isError ? (
        <ErrorState title={`We couldn’t load the ${title.toLowerCase()}`} message={items.error.message} onRetry={() => items.refetch()} retrying={items.isFetching} />
      ) : items.data.items.length === 0 ? (
        <EmptyState title={`No ${title.toLowerCase()} yet`} />
      ) : (
        <ul className="divide-y divide-border rounded-card bg-surface px-5 shadow-card">
          {items.data.items.map((item) => (
            <NamedItemRow key={item.id} item={item} busy={change.isPending} onRename={(n) => change.mutate({ id: item.id, name: n })} onDelete={() => change.mutate({ id: item.id })} />
          ))}
        </ul>
      )}
    </section>
  )
}
