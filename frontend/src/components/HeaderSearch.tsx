import { X } from 'lucide-react'
import { useEffect, useRef, type FormEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { Button } from './Button'

// Site-wide search. It writes `q` to the product list URL; on the list page the other filters are kept.
export function HeaderSearch() {
  const [params] = useSearchParams()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const onList = pathname === '/'
  const current = onList ? (params.get('q') ?? '') : ''

  const input = useRef<HTMLInputElement>(null)

  // Show the URL's q after Back, a new search or leaving the list. No remount, so the box keeps focus.
  useEffect(() => {
    if (input.current) input.current.value = current
  }, [current])

  const search = (q: string) => {
    const next = new URLSearchParams(onList ? params : undefined)
    next.delete('page')
    if (q) next.set('q', q)
    else next.delete('q')
    navigate({ pathname: '/', search: next.toString() })
  }

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    search(String(new FormData(e.currentTarget).get('q') ?? '').trim())
  }

  // Empties the box; if a search is applied, also drops it from the list. Filters and sort stay.
  const clear = () => {
    if (input.current) input.current.value = ''
    input.current?.focus()
    if (current) search('')
  }

  return (
    // flex-1 + justify-center keeps the box centred in the space between the logo and the nav.
    <form role="search" onSubmit={submit} className="order-last flex w-full justify-center sm:order-none sm:w-auto sm:flex-1">
      {/* The focus ring sits on the whole group, so input and button stay one aligned box */}
      <div className="flex w-full max-w-xl overflow-hidden rounded-control border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30">
        <label htmlFor="site-search" className="sr-only">
          Search laptops
        </label>
        <input
          ref={input}
          id="site-search"
          name="q"
          type="search"
          defaultValue={current}
          maxLength={100}
          placeholder="Search laptops by name or SKU"
          className="peer min-w-0 flex-1 bg-canvas px-3 py-2 text-sm outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        {/* Hidden while the box is empty, i.e. while the placeholder shows */}
        <button
          type="button"
          onClick={clear}
          aria-label="Clear search"
          className="cursor-pointer bg-canvas px-3 text-ink-muted peer-placeholder-shown:hidden hover:text-ink focus-visible:-outline-offset-2"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
        <Button type="submit" aria-label="Search" className="rounded-none px-3">
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-4-4" />
          </svg>
        </Button>
      </div>
    </form>
  )
}
