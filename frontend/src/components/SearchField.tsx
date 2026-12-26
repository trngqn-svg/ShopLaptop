import { Search } from 'lucide-react'
import { useEffect, useState } from 'react'
import { fieldClass } from './fieldClass'

const DELAY_MS = 400

interface Props {
  id: string
  label: string // read by screen readers and shown as the placeholder
  value: string // the search that is applied now
  onSearch: (text: string) => void
}

// Searches by itself once the user stops typing.
export function SearchField({ id, label, value, onSearch }: Props) {
  const [text, setText] = useState(value)
  const [applied, setApplied] = useState(value)

  // The search changed elsewhere (Back, "Clear filters"): show it. A search sent from here must not overwrite newer typing.
  if (value !== applied) {
    setApplied(value)
    if (value === '' || text.trim() === applied) setText(value)
  }

  useEffect(() => {
    const next = text.trim()
    if (next === value) return
    const timer = setTimeout(() => onSearch(next), DELAY_MS)
    return () => clearTimeout(timer)
  }, [text, value, onSearch])

  return (
    <div className="relative w-full sm:w-72">
      <label htmlFor={id} className="sr-only">{label}</label>
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-ink-muted" />
      <input id={id} type="search" maxLength={100} placeholder={label} value={text} onChange={(e) => setText(e.target.value)} className={`${fieldClass} indent-6`} />
    </div>
  )
}
