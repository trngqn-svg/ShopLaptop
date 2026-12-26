import type { PagedResult } from '../types/common'

// Reads every page of an admin list, 100 rows (the API's cap) at a time.
// Counting, searching and sorting need the whole list, because the API only filters and pages.
// shortcut: one request per 100 rows; add search, sort and count endpoints when a list passes about 1,000.
export async function getAllPages<T extends { id: number }>(page: (n: number) => Promise<PagedResult<T>>) {
  const first = await page(1)
  const others = Array.from({ length: Math.max(0, Math.ceil(first.totalCount / 100) - 1) }, (_, i) => page(i + 2))
  const rows = [first, ...(await Promise.all(others))].flatMap((p) => p.items)
  // A row added while reading pushes another one onto the next page, so it can come twice.
  return [...new Map(rows.map((row) => [row.id, row])).values()]
}
