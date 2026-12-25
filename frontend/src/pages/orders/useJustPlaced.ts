import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import type { OrderPageState } from './orderNavigation'

// True until the customer leaves the order they just placed. The router state is cleared at once, because the browser
// keeps it across reloads, and a reload or a later visit must show the normal order page.
export function useJustPlaced(orderId: number) {
  const { state, pathname } = useLocation()
  const navigate = useNavigate()
  const isNew = (state as OrderPageState | null)?.justPlaced === true
  const [placedId] = useState(isNew ? orderId : null)

  useEffect(() => {
    if (isNew) navigate(pathname, { replace: true, state: null })
  }, [isNew, navigate, pathname])

  return placedId === orderId
}
