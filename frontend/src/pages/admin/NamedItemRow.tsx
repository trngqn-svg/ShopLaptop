import { useState, type FormEvent } from 'react'
import { Button } from '../../components/Button'
import type { BrandDto } from '../../types/catalog'

interface Props {
  item: BrandDto // BrandDto and CategoryDto have the same shape
  busy: boolean
  onRename: (name: string) => void
  onDelete: () => void
}

export function NamedItemRow({ item, busy, onRename, onDelete }: Props) {
  const [editing, setEditing] = useState(false)
  const [name, setName] = useState(item.name)

  const save = (e: FormEvent) => {
    e.preventDefault()
    onRename(name)
    setEditing(false)
  }

  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3">
      {editing ? (
        <form onSubmit={save} className="flex flex-1 gap-2">
          <label htmlFor={`rename-${item.id}`} className="sr-only">New name for {item.name}</label>
          <input id={`rename-${item.id}`} value={name} maxLength={100} onChange={(e) => setName(e.target.value)} className="flex-1 rounded-control border border-border px-3 py-2 text-sm" autoFocus />
          <Button type="submit" disabled={busy}>Save</Button>
          <Button variant="secondary" onClick={() => { setEditing(false); setName(item.name) }}>Cancel</Button>
        </form>
      ) : (
        <>
          <div>
            <p className="font-medium">{item.name}</p>
            <p className="text-xs text-ink-muted">{item.slug}</p>
          </div>
          <div className="flex gap-2">
            <Button variant="secondary" onClick={() => setEditing(true)}>Rename</Button>
            <Button variant="dangerGhost" disabled={busy} onClick={() => confirm(`Delete "${item.name}"?`) && onDelete()}>
              Delete
            </Button>
          </div>
        </>
      )}
    </li>
  )
}
