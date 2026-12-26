import { Link } from 'react-router'

export function Logo({ to }: { to: string }) {
  return (
    <Link to={to} className="text-xl font-bold tracking-tight">
      Lap<span className="text-primary">topia</span>
    </Link>
  )
}
