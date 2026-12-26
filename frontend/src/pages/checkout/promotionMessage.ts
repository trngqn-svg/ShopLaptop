import { ApiError } from '../../api/client'
import { formatPrice } from '../../lib/format'
import { errorMessage } from '../../lib/problem'

const MESSAGES: Record<string, string> = {
  Unknown: 'We don’t know this code. Check the spelling.',
  Expired: 'This code has expired.',
  UsedUp: 'This code has been used up.',
  AlreadyUsed: 'You have already used this code.',
}

// Why a code cannot be used, in the customer's words (reasonCode in docs/api/promotions.md).
export function promotionMessage(error: unknown) {
  if (!(error instanceof ApiError)) return errorMessage(error)
  const { reasonCode = '', minSubtotal, errors } = error.problem
  if (reasonCode === 'MinimumNotMet' && minSubtotal !== undefined) return `This code needs an order of at least ${formatPrice(minSubtotal)}.`
  if (errors) return 'A laptop in your cart is no longer sold. Edit your cart first.' // the cart was the only thing left to refuse
  return MESSAGES[reasonCode] ?? errorMessage(error)
}
