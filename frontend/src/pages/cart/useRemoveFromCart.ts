import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { flushSync } from 'react-dom'
import { ApiError } from '../../api/client'
import { getProduct } from '../../api/products'
import type { CartLine } from '../../context/cartContext'
import { useCart } from '../../hooks/useCart'
import { cartProductKey } from '../../hooks/useFreshCart'
import { useToast } from '../../hooks/useToast'
import { errorMessage } from '../../lib/problem'

const LEAVE_MS = 200 // the row's collapse transition

// Removes a line once its row has collapsed, then offers Undo. Undo reads the product again first.
export function useRemoveFromCart(onRemoved: () => void) {
  const { lines, remove, restore } = useCart()
  const queryClient = useQueryClient()
  const showToast = useToast()
  const [leaving, setLeaving] = useState<number[]>([])

  const undo = async (line: CartLine, index: number) => {
    try {
      const product = await getProduct(line.productId)
      if (!product.isActive) throw new Error('This laptop is no longer sold.')
      if (product.stock === 0) throw new Error('This laptop is out of stock right now.')
      queryClient.setQueryData(cartProductKey(line.productId), product)
      const problem = restore(line, index, product)
      if (problem) throw new Error(problem)
      const short = product.stock < line.quantity
      showToast({ title: 'Item restored', detail: short ? `${line.name}. Only ${product.stock} left, so we lowered the quantity.` : line.name })
    } catch (error) {
      const gone = error instanceof ApiError && error.status === 404
      showToast({
        tone: 'error',
        title: 'Couldn’t restore the item',
        detail: gone ? 'This laptop is no longer sold.' : errorMessage(error),
        action: gone ? undefined : { label: 'Try again', onClick: () => undo(line, index) },
      })
    }
  }

  const removeLine = (line: CartLine) => {
    if (leaving.includes(line.productId)) return
    const index = lines.indexOf(line)
    setLeaving((ids) => [...ids, line.productId])
    // Not cancelled when the page closes: the customer asked for the removal.
    setTimeout(() => {
      flushSync(() => {
        remove(line.productId)
        setLeaving((ids) => ids.filter((id) => id !== line.productId))
      })
      showToast({ title: 'Item removed from cart', detail: line.name, action: { label: 'Undo', onClick: () => undo(line, index) } })
      onRemoved()
    }, LEAVE_MS)
  }

  return { leaving, removeLine }
}
