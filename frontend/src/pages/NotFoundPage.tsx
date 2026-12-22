import { Link } from 'react-router'
import { buttonClass } from '../components/buttonClass'
import { EmptyState } from '../components/EmptyState'

export function NotFoundPage() {
  return (
    <EmptyState
      title="Page not found"
      message="The address may be mistyped, or the page has moved."
      action={<Link to="/" className={buttonClass('secondary')}>Go to the shop</Link>}
    />
  )
}
