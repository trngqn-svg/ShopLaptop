import { createContext } from 'react'
import type { ProductSummaryDto } from '../types/catalog'

// What the cart remembers about a product, for display only. Checkout sends just productId + quantity,
// and the server sets the real prices (docs/api/orders.md).
export interface CartLine {
  productId: number
  slug: string
  name: string
  price: number // the final price when last read
  thumbnailUrl: string | null
  stock: number
  quantity: number
}

export const MAX_LINES = 20
export const MAX_QUANTITY = 99

export interface CartState {
  lines: CartLine[]
  itemCount: number
  subtotal: number
  // Returns false when the cart already has MAX_LINES other products.
  add: (product: ProductSummaryDto, quantity: number) => boolean
  // Copies fresh prices, stock and names into the lines that hold these products.
  sync: (products: ProductSummaryDto[]) => void
  setQuantity: (productId: number, quantity: number) => void
  remove: (productId: number) => void
  clear: () => void
}

export const CartContext = createContext<CartState | null>(null)
