import type { FormEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router'
import { Button } from './Button'

// Site-wide search. It writes `q` to the product list URL; on the list page the other filters are kept.
export function HeaderSearch() {
  const [params] = useSearchParams()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const onList = pathname === '/'
  const current = onList ? (params.get('q') ?? '') : ''

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const q = String(new FormData(e.currentTarget).get('q') ?? '').trim()
    const next = new URLSearchParams(onList ? params : undefined)
    next.delete('page')
    if (q) next.set('q', q)
    else next.delete('q')
    navigate({ pathname: '/', search: next.toString() })
  }

  return (
    // flex-1 + justify-center keeps the box centred in the space between the logo and the nav.
    <form role="search" onSubmit={submit} className="order-last flex w-full justify-center sm:order-none sm:w-auto sm:flex-1">
      {/* The focus ring sits on the whole group, so input and button stay one aligned box */}
      <div className="flex w-full max-w-xl overflow-hidden rounded-control border border-border focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/30">
        <label htmlFor="site-search" className="sr-only">
          Search laptops
        </label>
        {/* key re-mounts the input so it shows the URL's q after Back, Clear or a new search */}
        <input
          key={current}
          id="site-search"
          name="q"
          type="search"
          defaultValue={current}
          maxLength={100}
          placeholder="Search laptops by name or SKU"
          className="min-w-0 flex-1 bg-canvas px-3 py-2 text-sm outline-none"
        />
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
