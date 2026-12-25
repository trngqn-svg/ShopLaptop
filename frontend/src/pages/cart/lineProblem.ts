import type { CartLine } from '../../context/cartContext'

// Why this line cannot be ordered as it is, or null. Checkout stays closed until every line is fine.
export function lineProblem(line: CartLine, isGone: boolean): string | null {
  if (isGone) return 'No longer sold. Remove it to check out.'
  if (line.stock === 0) return 'Out of stock. Remove it to check out.'
  if (line.quantity > line.stock) return `Only ${line.stock} left. Lower the quantity to check out.`
  return null
}
