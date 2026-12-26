import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { ApiError } from '../../api/client'
import { createOrder } from '../../api/orders'
import { useCart } from '../../hooks/useCart'
import { fieldErrors } from '../../lib/problem'
import { JUST_PLACED } from '../orders/orderNavigation'
import { promotionMessage } from './promotionMessage'
import { PREVIEW_KEY, usePromotionCode } from './usePromotionCode'

export interface ShippingInfo {
  shippingName: string
  shippingPhone: string
  shippingAddress: string
}

// Places the order from the cart and explains failures in cart terms (which laptop is short or gone).
export function useCheckout() {
  const { lines, subtotal, clear } = useCart()
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const promotion = usePromotionCode(lines)
  const discount = promotion.applied?.discount ?? 0
  const total = subtotal - discount

  const mutation = useMutation({
    mutationFn: (shipping: ShippingInfo) =>
      createOrder({
        ...shipping,
        promotionCode: promotion.applied?.code ?? null,
        expectedTotal: total,
        items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
      }),
    onSuccess: (order) => {
      clear()
      queryClient.invalidateQueries({ queryKey: ['orders'] })
      queryClient.invalidateQueries({ queryKey: ['products'] }) // stock changed
      queryClient.setQueryData(['orders', order.id], order)
      navigate(`/orders/${order.id}`, { replace: true, state: JUST_PLACED })
    },
    onError: (e) => {
      if (!(e instanceof ApiError)) return
      if (e.problem.reasonCode) promotion.clear() // show the full total, so the customer decides again
      if (e.problem.total !== undefined) {
        queryClient.invalidateQueries({ queryKey: ['product'] }) // reload cart prices
        queryClient.invalidateQueries({ queryKey: [PREVIEW_KEY] }) // or the code changed
      }
    },
  })

  const error = mutation.error
  const fields = fieldErrors(error)
  const nameOf = (productId: number) => lines.find((l) => l.productId === productId)?.name ?? `Product #${productId}`

  const shortProducts =
    error instanceof ApiError && error.status === 409 ? (error.problem.productIds ?? []).map(nameOf) : []
  const changedTotal = error instanceof ApiError ? error.problem.total : undefined
  // items[i].productId errors point at cart lines by index, in the order they were sent.
  const unavailableProducts = lines.filter((_, i) => fields[`items[${i}].productId`]).map((l) => l.name)
  const shippingErrors = { shippingName: fields.shippingName, shippingPhone: fields.shippingPhone, shippingAddress: fields.shippingAddress }
  const refusedCode = error instanceof ApiError && error.problem.reasonCode ? promotionMessage(error) : undefined
  const known = refusedCode !== undefined || changedTotal !== undefined || shortProducts.length > 0 || unavailableProducts.length > 0 || Object.values(shippingErrors).some(Boolean)

  return {
    promotion,
    subtotal,
    discount,
    total,
    refusedCode,
    placeOrder: (shipping: ShippingInfo) => {
      if (!promotion.blocksOrder()) mutation.mutate(shipping)
    },
    isPlacing: mutation.isPending,
    isPlaced: mutation.isSuccess,
    shippingErrors,
    shortProducts,
    changedTotal,
    unavailableProducts,
    otherError: error && !known ? (fields.items ?? error.message) : null,
  }
}
