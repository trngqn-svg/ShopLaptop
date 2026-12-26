import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { previewPromotion } from '../../api/promotions'
import type { CartLine } from '../../context/cartContext'
import { promotionMessage } from './promotionMessage'

export const PROMOTION_FIELD = 'promotion-code'
export const PREVIEW_KEY = 'promotion-preview'

// The code field at checkout. The server works out the discount, again whenever a price in the cart changes.
export function usePromotionCode(lines: CartLine[]) {
  const [text, setText] = useState('')
  const [code, setCode] = useState('') // the one sent to the server
  const [forgotten, setForgotten] = useState(false) // tried to order with a typed code that was never applied

  const preview = useQuery({
    queryKey: [PREVIEW_KEY, code, lines.map((l) => [l.productId, l.quantity, l.price])],
    queryFn: ({ signal }) => previewPromotion({ code, items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })) }, signal),
    enabled: code !== '' && lines.length > 0,
    staleTime: 0,
    gcTime: 0,
    networkMode: 'always', // offline must show an error, not wait
  })
  const applied = code !== '' && preview.isSuccess ? preview.data : null

  const change = (value: string) => {
    setText(value)
    setCode('')
    setForgotten(false)
  }

  return {
    text,
    change,
    clear: () => change(''),
    apply: () => {
      const typed = text.trim()
      setForgotten(false)
      if (typed && typed === code) preview.refetch()
      else setCode(typed)
    },
    applied,
    isChecking: code !== '' && preview.isFetching,
    isWaiting: code !== '' && preview.isPending, // the total is not known yet
    error: forgotten ? 'Apply this code or clear the field before you order.' : code !== '' && preview.isError ? promotionMessage(preview.error) : undefined,
    // True when a typed code was never applied, so nobody pays the full price by accident.
    blocksOrder: () => {
      const blocked = text.trim() !== '' && code === ''
      setForgotten(blocked)
      if (blocked) document.getElementById(PROMOTION_FIELD)?.focus()
      return blocked
    },
  }
}
