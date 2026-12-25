import { useLayoutEffect, useRef } from 'react'
import { Check } from 'lucide-react'
import { Link } from 'react-router'
import { buttonClass } from './buttonClass'

interface Props {
  productName: string
  // True when this link just replaced the add button: keyboard focus then moves here instead of getting lost.
  takeFocus: boolean
  className?: string
}

// Shown wherever a product can be added, for as long as it is in the cart.
export function ViewCartLink({ productName, takeFocus, className = '' }: Props) {
  const ref = useRef<HTMLAnchorElement>(null)
  useLayoutEffect(() => {
    if (takeFocus && document.activeElement === document.body) ref.current?.focus({ preventScroll: true })
  }, [takeFocus])

  return (
    <Link ref={ref} to="/cart" className={`${buttonClass('success')} ${className}`}>
      <Check aria-hidden="true" className="size-4" />
      View cart<span className="sr-only">: {productName} is in your cart</span>
    </Link>
  )
}
