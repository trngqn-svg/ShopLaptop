import { useCallback, useEffect, useState, type ReactNode } from 'react'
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

const snapshot = (p: ProductSummaryDto) => ({ slug: p.slug, name: p.name, price: p.finalPrice, thumbnailUrl: p.thumbnailUrl, stock: p.stock })

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(load)

  useEffect(() => localStorage.setItem(STORAGE_KEY, JSON.stringify(lines)), [lines])

  // Keep tabs in sync: another tab changed the cart.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => e.key === STORAGE_KEY && setLines(load())
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const add = (product: ProductSummaryDto, quantity: number) => {
    const existing = lines.find((l) => l.productId === product.id)
    if (!existing && lines.length >= MAX_LINES) return false
    const line: CartLine = {
      productId: product.id,
      ...snapshot(product),
      quantity: clamp((existing?.quantity ?? 0) + quantity, product.stock),
    }
    setLines(existing ? lines.map((l) => (l.productId === product.id ? line : l)) : [...lines, line])
    return true
  }

  const sync = useCallback((products: ProductSummaryDto[]) => {
    setLines((current) =>
      current.map((line) => {
        const product = products.find((p) => p.id === line.productId)
        return product ? { ...line, ...snapshot(product) } : line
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
      setLines(lines.map((l) => (l.productId === productId ? { ...l, quantity: clamp(quantity, l.stock) } : l))),
    remove: (productId: number) => setLines(lines.filter((l) => l.productId !== productId)),
    clear: () => setLines([]),
  }

  return <CartContext value={value}>{children}</CartContext>
}
