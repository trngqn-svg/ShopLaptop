import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef } from 'react'
import { errorMessage } from '../lib/problem'
import type { OrderDto } from '../types/orders'
import { useToast } from './useToast'

interface Options<T> {
  orderId: number
  send: (input: T) => Promise<OrderDto>
  done: (updated: OrderDto) => string // toast titles
  failed: string
}

// Changes an order's status, then updates every page that shows it.
export function useOrderUpdate<T = void>({ orderId, send, done, failed }: Options<T>) {
  const queryClient = useQueryClient()
  const showToast = useToast()
  const inFlight = useRef(false) // a second click can arrive before the button renders as busy

  const mutation = useMutation({
    mutationFn: send,
    networkMode: 'always', // offline must show an error, not wait
    onSuccess: (updated) => {
      queryClient.setQueryData(['orders', updated.id], updated)
      showToast({ title: done(updated) })
    },
    onError: (error) => showToast({ tone: 'error', title: failed, detail: errorMessage(error) }),
    onSettled: (_, error) => {
      inFlight.current = false
      // After a refusal the order has probably changed meanwhile, so read it again.
      if (error) queryClient.invalidateQueries({ queryKey: ['orders', orderId] })
      queryClient.invalidateQueries({ queryKey: ['orders', 'list'] })
      // Cancelling returns stock.
      queryClient.invalidateQueries({ queryKey: ['products'] })
      queryClient.invalidateQueries({ queryKey: ['product'] })
    },
  })

  const update = (input: T, onSettled?: () => void) => {
    if (inFlight.current) return
    inFlight.current = true
    mutation.mutate(input, { onSettled })
  }

  return { update, isPending: mutation.isPending }
}
