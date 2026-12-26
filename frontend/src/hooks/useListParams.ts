import { useSearchParams } from 'react-router'

export const PAGE_SIZES = [10, 20, 50, 100]
const DEFAULT_PAGE_SIZE = 20
const TYPED = ['q', 'from', 'to'] // these change per keystroke, so they do not each become a step of Back

// Search, filters, sort and page of an admin list. They live in the URL, so Back and a reload keep them.
export function useListParams() {
  const [params, setParams] = useSearchParams()
  const get = (key: string) => params.get(key) ?? ''

  // Any change goes back to page 1; pass `page` alone to change pages. '' removes a filter.
  const searchWith = (changes: Record<string, string>, current = params) => {
    const next = new URLSearchParams(current)
    for (const [key, value] of Object.entries({ page: '', ...changes })) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    return next.toString()
  }
  // Starts from the address bar: `params` is still the old one when two changes come faster than a long table renders.
  const set = (changes: Record<string, string>) =>
    setParams(searchWith(changes, new URLSearchParams(window.location.search)), { replace: Object.keys(changes).some((key) => TYPED.includes(key)) })

  const pageSize = PAGE_SIZES.find((n) => n === Number(get('pageSize'))) ?? DEFAULT_PAGE_SIZE
  const requestedPage = Math.max(1, Math.floor(Number(get('page'))) || 1)

  // For lists that are read whole; the others send requestedPage and pageSize to the API.
  const paginate = <T,>(matches: T[]) => {
    // The last page can disappear, e.g. when its only row leaves the open tab.
    const page = Math.min(requestedPage, Math.max(1, Math.ceil(matches.length / pageSize)))
    return { page, pageSize, totalCount: matches.length, rows: matches.slice((page - 1) * pageSize, page * pageSize) }
  }

  return { get, set, searchWith, pageSize, requestedPage, paginate, clear: () => setParams({}) }
}
