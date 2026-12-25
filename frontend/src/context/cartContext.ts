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
  // Missing in carts saved before these fields existed; the next sync fills them in.
  regularPrice?: number
  addedPrice?: number // the final price when the customer added it, to tell them when it changed
  cpu?: string
  ramGb?: number
  storageGb?: number
}

export const MAX_LINES = 20
export const MAX_QUANTITY = 99

export interface CartState {
  lines: CartLine[]
  itemCount: number
  subtotal: number
  // Returns why nothing was added, or null when it was.
  add: (product: ProductSummaryDto, quantity: number) => string | null
  // Copies fresh prices, stock and names into the lines that hold these products.
  sync: (products: ProductSummaryDto[]) => void
  setQuantity: (productId: number, quantity: number) => void
  remove: (productId: number) => void
  // Puts a removed line back at its old place with fresh data. Returns why it could not, or null.
  restore: (line: CartLine, index: number, product: ProductSummaryDto) => string | null
  clear: () => void
}

export const CartContext = createContext<CartState | null>(null)
