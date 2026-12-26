import { isLowStock } from '../lib/stock'

interface Props {
  stock: number
}

export function StockBadge({ stock }: Props) {
  if (stock === 0) return <span className="text-sm font-medium text-danger">Out of stock</span>
  if (isLowStock(stock)) return <span className="text-sm font-medium text-warning">Only {stock} left</span>
  return <span className="text-sm font-medium text-success">In stock</span>
}
