import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'
import { ApiError } from '../api/client'
import { getProduct } from '../api/products'
import { errorMessage } from '../lib/problem'
import { useCart } from './useCart'
import { useToast } from './useToast'

const ADDED_MS = 2000
const MIN_LOADING_MS = 400 // a shorter spinner only flickers

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

// The cart lives in the browser, so adding means: read the product again, check it can still be bought, then store it.
export function useAddToCart(productId: number) {
  const { add } = useCart()
  const showToast = useToast()
  const busy = useRef(false)
  const { mutate, reset, isPending, isSuccess, submittedAt } = useMutation({
    networkMode: 'always', // offline must fail with a message, not wait
    mutationFn: async (quantity: number) => {
      const [product] = await Promise.all([getProduct(productId), wait(MIN_LOADING_MS)])
      if (!product.isActive) throw new Error('This laptop is no longer sold.')
      if (product.stock === 0) throw new Error('This laptop is out of stock right now.')
      const problem = add(product, quantity)
      if (problem) throw new Error(problem)
      return product
    },
    onSuccess: (product) => showToast({ title: 'Added to cart', detail: product.name, link: { to: '/cart', label: 'View cart' } }),
    onError: (error) => {
      const gone = error instanceof ApiError && error.status === 404
      showToast({ tone: 'error', title: 'Couldn’t add to cart', detail: gone ? 'This laptop is no longer sold.' : errorMessage(error) })
    },
    onSettled: () => {
      busy.current = false
    },
  })

  useEffect(() => {
    if (!isSuccess) return
    const timer = setTimeout(reset, ADDED_MS)
    return () => clearTimeout(timer)
  }, [isSuccess, submittedAt, reset])

  // isPending reaches the button a moment after the click, too late to stop a fast double click.
  const addToCart = (quantity: number) => {
    if (busy.current) return
    busy.current = true
    mutate(quantity)
  }

  return { addToCart, isAdding: isPending, isAdded: isSuccess }
}
