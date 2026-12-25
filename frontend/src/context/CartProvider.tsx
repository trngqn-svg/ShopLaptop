import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import type { ProductSummaryDto } from '../types/catalog'
import { CartContext, MAX_LINES, MAX_QUANTITY, type CartLine } from './cartContext'

const STORAGE_KEY = 'shoplaptop.cart' // cart data only, never tokens

function load(): CartLine[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]')
    return Array.isArray(parsed) ? (parsed as CartLine[]).filter((l) => Number.isInteger(l?.productId) && l.quantity > 0) : []
  } catch {
    return []
  }
}

const clamp = (quantity: number, stock: number) => Math.max(1, Math.min(quantity, MAX_QUANTITY, Math.max(stock, 1)))

const CART_FULL = `Your cart already has ${MAX_LINES} different laptops, the most one order can hold.`

const snapshot = (p: ProductSummaryDto) => ({
  slug: p.slug,
  name: p.name,
  price: p.finalPrice,
  regularPrice: p.price,
  thumbnailUrl: p.thumbnailUrl,
  stock: p.stock,
  cpu: p.cpu,
  ramGb: p.ramGb,
  storageGb: p.storageGb,
})

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(load)

  // `add` runs after a request, when the `lines` it was created with may be old: two quick adds must both count.
  const latest = useRef(lines)
  useLayoutEffect(() => {
    latest.current = lines
  }, [lines])

  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(lines)), [lines])

  // Keep tabs in sync: another tab changed the cart.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => e.key === STORAGE_KEY && setLines(load())
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const add = (product: ProductSummaryDto, quantity: number) => {
    const current = latest.current
    const existing = current.find((l) => l.productId === product.id)
    if (!existing && current.length >= MAX_LINES) return CART_FULL
    const line: CartLine = {
      productId: product.id,
      ...snapshot(product),
      addedPrice: product.finalPrice,
      quantity: clamp((existing?.quantity ?? 0) + quantity, product.stock),
    }
    if (existing && line.quantity <= existing.quantity) return `Your cart already has ${existing.quantity} of this laptop, the most you can order now.`
    latest.current = existing ? current.map((l) => (l.productId === product.id ? line : l)) : [...current, line]
    setLines(latest.current)
    return null
  }

  const restore = (line: CartLine, index: number, product: ProductSummaryDto) => {
    const current = latest.current
    if (current.some((l) => l.productId === line.productId)) return null // added again in the meantime
    if (current.length >= MAX_LINES) return CART_FULL
    latest.current = current.toSpliced(index, 0, { ...line, ...snapshot(product), quantity: clamp(line.quantity, product.stock) })
    setLines(latest.current)
    return null
  }

  const sync = useCallback((products: ProductSummaryDto[]) => {
    setLines((current) =>
      current.map((line) => {
        const product = products.find((p) => p.id === line.productId)
        return product ? { ...line, addedPrice: line.addedPrice ?? line.price, ...snapshot(product) } : line
      }),
    )
  }, [])

  const value = {
    lines,
    itemCount: lines.reduce((sum, l) => sum + l.quantity, 0),
    subtotal: lines.reduce((sum, l) => sum + l.price * l.quantity, 0),
    add,
    sync,
    setQuantity: (productId: number, quantity: number) =>
      setLines((current) => current.map((l) => (l.productId === productId ? { ...l, quantity: clamp(quantity, l.stock) } : l))),
    remove: (productId: number) => setLines((current) => current.filter((l) => l.productId !== productId)),
    restore,
    clear: () => setLines([]),
  }

  return <CartContext value={value}>{children}</CartContext>
}
