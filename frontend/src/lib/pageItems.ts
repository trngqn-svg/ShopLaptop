export type PageItem = number | 'gap-start' | 'gap-end'

const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i)

// What the pagination bar shows: first, last, current and its neighbours, gaps between.
// Above 7 pages it always returns 7 items, so the buttons do not move while paging.
export function pageItems(page: number, pages: number): PageItem[] {
  if (pages <= 7) return range(1, pages)
  if (page <= 4) return [...range(1, 5), 'gap-end', pages]
  if (page >= pages - 3) return [1, 'gap-start', ...range(pages - 4, pages)]
  return [1, 'gap-start', page - 1, page, page + 1, 'gap-end', pages]
}
