import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router'
import { Button } from '../../components/Button'
import { buttonClass } from '../../components/buttonClass'

interface Props {
  label: string
  blocked: boolean // a line must be fixed first
}

export function CheckoutLink({ label, blocked }: Props) {
  const content = (
    <>
      {label}
      <ArrowRight aria-hidden="true" className="size-4" />
    </>
  )
  // A link cannot be disabled, so a blocked checkout is a disabled button that looks the same.
  return blocked ? <Button disabled>{content}</Button> : <Link to="/checkout" className={buttonClass('primary')}>{content}</Link>
}
